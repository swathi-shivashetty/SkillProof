package com.skillproof.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.skillproof.exception.ApiException;
import com.skillproof.model.AssessmentAttempt;
import com.skillproof.model.CodingQuestion;
import com.skillproof.model.Notification;
import com.skillproof.model.User;
import com.skillproof.model.enums.NotificationType;
import com.skillproof.repository.AssessmentAttemptRepository;
import com.skillproof.repository.CodingQuestionRepository;
import com.skillproof.repository.NotificationRepository;
import com.skillproof.service.CurrentUserService;
import com.skillproof.service.Judge0Service;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/assessments")
public class AssessmentController {

    private final CurrentUserService currentUserService;
    private final CodingQuestionRepository questionRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final NotificationRepository notificationRepository;
    private final Judge0Service judge0Service;
    private final ObjectMapper objectMapper;

    public AssessmentController(
            CurrentUserService currentUserService,
            CodingQuestionRepository questionRepository,
            AssessmentAttemptRepository attemptRepository,
            NotificationRepository notificationRepository,
            Judge0Service judge0Service,
            ObjectMapper objectMapper) {
        this.currentUserService = currentUserService;
        this.questionRepository = questionRepository;
        this.attemptRepository = attemptRepository;
        this.notificationRepository = notificationRepository;
        this.judge0Service = judge0Service;
        this.objectMapper = objectMapper;
    }

    public record RunCodeRequest(
            @NotNull Long questionId,
            @NotBlank String language,
            @NotBlank String sourceCode,
            String customInput
    ) {}

    public record SubmitCodeRequest(
            @NotNull Long questionId,
            @NotBlank String language,
            @NotBlank String sourceCode
    ) {}

    public record TestCaseItem(String input, String expectedOutput, boolean hidden) {}

    @GetMapping
    public Map<String, Object> getQuestions() {
        currentUserService.requireUser();
        List<Map<String, Object>> questions = questionRepository.findByActiveTrueOrderByIdAsc()
                .stream()
                .map(q -> {
                    List<TestCaseItem> allTests = parseTestCases(q.getTestCasesJson());
                    List<Map<String, Object>> visibleTests = allTests.stream()
                            .filter(tc -> !tc.hidden())
                            .map(tc -> Map.<String, Object>of(
                                    "input", tc.input(),
                                    "expectedOutput", tc.expectedOutput()
                            )).toList();

                    Map<String, Object> starterCode = Map.of();
                    if (q.getStarterCodeJson() != null && !q.getStarterCodeJson().isBlank()) {
                        try {
                            starterCode = objectMapper.readValue(q.getStarterCodeJson(), new TypeReference<>() {});
                        } catch (Exception ignored) {}
                    }

                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", q.getId());
                    m.put("title", q.getTitle());
                    m.put("slug", q.getSlug());
                    m.put("difficulty", q.getDifficulty().name());
                    m.put("topic", q.getTopic());
                    m.put("description", q.getDescription());
                    m.put("inputFormat", q.getInputFormat());
                    m.put("outputFormat", q.getOutputFormat());
                    m.put("constraints", q.getConstraintsText());
                    m.put("sampleInput", q.getSampleInput());
                    m.put("sampleOutput", q.getSampleOutput());
                    m.put("visibleTestCases", visibleTests);
                    m.put("totalTestCasesCount", allTests.size());
                    m.put("starterCode", starterCode);
                    return m;
                }).toList();

        return Map.of(
                "judge0Configured", judge0Service.isConfigured(),
                "supportedLanguages", List.of("c", "cpp", "java", "python"),
                "questions", questions
        );
    }

    @PostMapping("/run")
    public Map<String, Object> runCode(@Valid @RequestBody RunCodeRequest req) {
        currentUserService.requireUser();
        CodingQuestion q = questionRepository.findById(req.questionId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Coding question not found"));

        String input = (req.customInput() != null && !req.customInput().isEmpty())
                ? req.customInput()
                : q.getSampleInput();

        Judge0Service.ExecutionResult result = judge0Service.execute(req.language(), req.sourceCode(), input);
        if (!result.configured()) {
            return Map.of(
                    "configured", false,
                    "status", "NOT_CONFIGURED",
                    "message", result.errorOutput()
            );
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("configured", true);
        res.put("success", result.success());
        res.put("status", result.status());
        res.put("stdout", result.stdout());
        res.put("errorOutput", result.errorOutput());
        res.put("executionTimeMs", result.executionTimeMs());
        res.put("expectedSampleOutput", q.getSampleOutput());
        return res;
    }

    @PostMapping("/submit")
    @Transactional
    public Map<String, Object> submitCode(@Valid @RequestBody SubmitCodeRequest req) {
        User user = currentUserService.requireUser();
        CodingQuestion q = questionRepository.findById(req.questionId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Coding question not found"));

        if (!judge0Service.isConfigured()) {
            return Map.of(
                    "configured", false,
                    "status", "NOT_CONFIGURED",
                    "message", "Judge0 API is not configured on the backend. Configure JUDGE0_API_URL (and JUDGE0_API_KEY if required) before submitting assessments."
            );
        }

        List<TestCaseItem> testCases = parseTestCases(q.getTestCasesJson());
        if (testCases.isEmpty()) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Question has no configured test cases");
        }

        int passed = 0;
        int totalTimeMs = 0;
        String finalStatus = "Accepted";
        StringBuilder outputSummary = new StringBuilder();
        List<Map<String, Object>> testCaseResults = new ArrayList<>();

        for (int i = 0; i < testCases.size(); i++) {
            TestCaseItem tc = testCases.get(i);
            Judge0Service.ExecutionResult exec = judge0Service.execute(req.language(), req.sourceCode(), tc.input());

            if (exec.executionTimeMs() != null) {
                totalTimeMs += exec.executionTimeMs();
            }

            if (!exec.success()) {
                finalStatus = exec.status();
                if (!exec.errorOutput().isBlank()) {
                    outputSummary.append("Test ").append(i + 1).append(": ").append(exec.errorOutput()).append("\n");
                }
                testCaseResults.add(Map.of(
                        "testNumber", i + 1,
                        "hidden", tc.hidden(),
                        "passed", false,
                        "status", exec.status(),
                        "error", tc.hidden() ? "Execution error on hidden test case" : exec.errorOutput()
                ));
                if ("Compilation Error".equalsIgnoreCase(exec.status()) || "ERROR".equalsIgnoreCase(exec.status())) {
                    // Stop early on compilation or infrastructure errors
                    break;
                }
                continue;
            }

            String actual = normalize(exec.stdout());
            String expected = normalize(tc.expectedOutput());
            boolean matched = actual.equals(expected);
            if (matched) {
                passed++;
            } else if ("Accepted".equals(finalStatus)) {
                finalStatus = "Wrong Answer";
            }

            Map<String, Object> tcResult = new LinkedHashMap<>();
            tcResult.put("testNumber", i + 1);
            tcResult.put("hidden", tc.hidden());
            tcResult.put("passed", matched);
            tcResult.put("status", matched ? "Passed" : "Wrong Answer");
            if (!tc.hidden()) {
                tcResult.put("input", tc.input());
                tcResult.put("expectedOutput", tc.expectedOutput());
                tcResult.put("actualOutput", exec.stdout());
            }
            testCaseResults.add(tcResult);
        }

        int total = testCases.size();
        int score = (int) Math.round((passed * 100.0) / total);
        if (passed == total) {
            finalStatus = "Accepted";
        }

        AssessmentAttempt attempt = new AssessmentAttempt();
        attempt.setStudent(user);
        attempt.setQuestion(q);
        attempt.setLanguage(req.language().toLowerCase());
        attempt.setSubmittedCode(req.sourceCode());
        attempt.setPassedTestCases(passed);
        attempt.setTotalTestCases(total);
        attempt.setScore(score);
        attempt.setMaxScore(100);
        attempt.setExecutionStatus(finalStatus);
        attempt.setExecutionOutput(outputSummary.toString().isBlank() ? finalStatus : outputSummary.toString().trim());
        attempt.setExecutionTimeMs(totalTimeMs);
        attempt = attemptRepository.save(attempt);

        Notification n = new Notification();
        n.setUser(user);
        n.setTitle("Assessment Completed: " + q.getTitle());
        n.setMessage("Scored " + score + "% (" + passed + "/" + total + " test cases passed) in " + req.language().toUpperCase() + ".");
        n.setType(score >= 60 ? NotificationType.SUCCESS : NotificationType.WARNING);
        notificationRepository.save(n);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("configured", true);
        res.put("attemptId", attempt.getId());
        res.put("questionTitle", q.getTitle());
        res.put("language", attempt.getLanguage());
        res.put("score", score);
        res.put("passedTestCases", passed);
        res.put("totalTestCases", total);
        res.put("executionStatus", finalStatus);
        res.put("executionTimeMs", totalTimeMs);
        res.put("testCaseResults", testCaseResults);
        return res;
    }

    @GetMapping("/history")
    public List<Map<String, Object>> getHistory() {
        User user = currentUserService.requireUser();
        return attemptRepository.findByStudentIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(a -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", a.getId());
                    m.put("questionId", a.getQuestion().getId());
                    m.put("questionTitle", a.getQuestion().getTitle());
                    m.put("difficulty", a.getQuestion().getDifficulty().name());
                    m.put("language", a.getLanguage());
                    m.put("score", a.getScore());
                    m.put("passedTestCases", a.getPassedTestCases());
                    m.put("totalTestCases", a.getTotalTestCases());
                    m.put("executionStatus", a.getExecutionStatus());
                    m.put("executionTimeMs", a.getExecutionTimeMs() != null ? a.getExecutionTimeMs() : 0);
                    m.put("createdAt", a.getCreatedAt());
                    return m;
                }).toList();
    }

    private List<TestCaseItem> parseTestCases(String json) {
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    private String normalize(String text) {
        if (text == null) return "";
        return text.replace("\r\n", "\n").trim();
    }
}
