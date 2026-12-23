package com.skillproof.model;

import jakarta.persistence.*;

@Entity
@Table(name = "assessment_attempts")
public class AssessmentAttempt extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "question_id", nullable = false)
    private CodingQuestion question;

    @Column(nullable = false, length = 30)
    private String language;

    @Column(name = "submitted_code", nullable = false, columnDefinition = "LONGTEXT")
    private String submittedCode;

    @Column(nullable = false)
    private int score = 0;

    @Column(name = "max_score", nullable = false)
    private int maxScore = 100;

    @Column(name = "passed_test_cases", nullable = false)
    private int passedTestCases = 0;

    @Column(name = "total_test_cases", nullable = false)
    private int totalTestCases = 0;

    @Column(name = "execution_status", nullable = false, length = 60)
    private String executionStatus;

    @Column(name = "execution_output", columnDefinition = "TEXT")
    private String executionOutput;

    @Column(name = "execution_time_ms")
    private Integer executionTimeMs;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public User getStudent() { return student; }
    public void setStudent(User student) { this.student = student; }
    public CodingQuestion getQuestion() { return question; }
    public void setQuestion(CodingQuestion question) { this.question = question; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getSubmittedCode() { return submittedCode; }
    public void setSubmittedCode(String submittedCode) { this.submittedCode = submittedCode; }
    public int getScore() { return score; }
    public void setScore(int score) { this.score = score; }
    public int getMaxScore() { return maxScore; }
    public void setMaxScore(int maxScore) { this.maxScore = maxScore; }
    public int getPassedTestCases() { return passedTestCases; }
    public void setPassedTestCases(int passedTestCases) { this.passedTestCases = passedTestCases; }
    public int getTotalTestCases() { return totalTestCases; }
    public void setTotalTestCases(int totalTestCases) { this.totalTestCases = totalTestCases; }
    public String getExecutionStatus() { return executionStatus; }
    public void setExecutionStatus(String executionStatus) { this.executionStatus = executionStatus; }
    public String getExecutionOutput() { return executionOutput; }
    public void setExecutionOutput(String executionOutput) { this.executionOutput = executionOutput; }
    public Integer getExecutionTimeMs() { return executionTimeMs; }
    public void setExecutionTimeMs(Integer executionTimeMs) { this.executionTimeMs = executionTimeMs; }
}
