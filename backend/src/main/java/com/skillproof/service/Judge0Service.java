package com.skillproof.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

@Service
public class Judge0Service {

    private static final Map<String, Integer> LANGUAGE_IDS = Map.of(
            "c", 50,       // C (GCC 9.2.0)
            "cpp", 54,     // C++ (GCC 9.2.0)
            "java", 62,    // Java (OpenJDK 13.0.1)
            "python", 71   // Python (3.8.1)
    );

    private final String apiUrl;
    private final String apiKey;
    private final String rapidApiHost;
    private final RestTemplate restTemplate;

    public Judge0Service(
            @Value("${app.judge0.api-url:}") String apiUrl,
            @Value("${app.judge0.api-key:}") String apiKey,
            @Value("${app.judge0.rapidapi-host:}") String rapidApiHost) {
        this.apiUrl = apiUrl == null ? "" : apiUrl.trim().replaceAll("/+$", "");
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.rapidApiHost = rapidApiHost == null ? "" : rapidApiHost.trim();

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(8000);
        factory.setReadTimeout(20000);
        this.restTemplate = new RestTemplate(factory);
    }

    public boolean isConfigured() {
        return !apiUrl.isBlank();
    }

    public ExecutionResult execute(String language, String sourceCode, String stdin) {
        if (!isConfigured()) {
            return ExecutionResult.notConfigured(
                "Judge0 API is not configured on the backend. Set the JUDGE0_API_URL (and optionally JUDGE0_API_KEY / JUDGE0_RAPIDAPI_HOST) environment variables to enable remote C, C++, Java, and Python execution."
            );
        }

        Integer langId = LANGUAGE_IDS.get(language.toLowerCase());
        if (langId == null) {
            return ExecutionResult.error("Unsupported language: " + language + ". Supported: C, C++, Java, Python.");
        }

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            if (!apiKey.isBlank()) {
                if (!rapidApiHost.isBlank()) {
                    headers.set("X-RapidAPI-Key", apiKey);
                    headers.set("X-RapidAPI-Host", rapidApiHost);
                } else {
                    headers.set("X-Auth-Token", apiKey);
                }
            }

            Map<String, Object> payload = new HashMap<>();
            payload.put("source_code", encodeB64(sourceCode));
            payload.put("language_id", langId);
            payload.put("stdin", encodeB64(stdin == null ? "" : stdin));
            payload.put("cpu_time_limit", 5);

            String submitUrl = apiUrl + "/submissions?base64_encoded=true&wait=true";
            ResponseEntity<Map> response = restTemplate.exchange(
                    submitUrl, HttpMethod.POST, new HttpEntity<>(payload, headers), Map.class);

            Map body = response.getBody();
            if (body == null) {
                return ExecutionResult.error("Empty response from Judge0 execution server.");
            }

            // If Judge0 returned a token without waiting, poll up to 12 times
            if (body.get("status") == null && body.get("token") != null) {
                String token = String.valueOf(body.get("token"));
                body = pollSubmission(token, headers);
                if (body == null) {
                    return ExecutionResult.error("Judge0 execution timed out while waiting for result.");
                }
            }

            return parseResult(body);
        } catch (RestClientException ex) {
            return ExecutionResult.error("Failed to communicate with Judge0 server: " + ex.getMessage());
        }
    }

    private Map pollSubmission(String token, HttpHeaders headers) {
        String getUrl = apiUrl + "/submissions/" + token + "?base64_encoded=true";
        for (int i = 0; i < 12; i++) {
            try {
                Thread.sleep(800);
                ResponseEntity<Map> res = restTemplate.exchange(getUrl, HttpMethod.GET, new HttpEntity<>(headers), Map.class);
                Map body = res.getBody();
                if (body != null && body.get("status") instanceof Map statusMap) {
                    Object idObj = statusMap.get("id");
                    if (idObj instanceof Number n && n.intValue() > 2) {
                        return body;
                    }
                }
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                return null;
            } catch (RestClientException ignored) {
            }
        }
        return null;
    }

    private ExecutionResult parseResult(Map body) {
        String stdout = decodeB64(body.get("stdout"));
        String stderr = decodeB64(body.get("stderr"));
        String compileOutput = decodeB64(body.get("compile_output"));
        String message = decodeB64(body.get("message"));

        int statusId = 0;
        String statusDesc = "Unknown";
        if (body.get("status") instanceof Map statusMap) {
            if (statusMap.get("id") instanceof Number n) statusId = n.intValue();
            if (statusMap.get("description") != null) statusDesc = String.valueOf(statusMap.get("description"));
        }

        Integer timeMs = null;
        if (body.get("time") != null) {
            try {
                timeMs = (int) Math.round(Double.parseDouble(String.valueOf(body.get("time"))) * 1000);
            } catch (NumberFormatException ignored) {}
        }

        String combinedErr = String.join("\n",
                compileOutput.isBlank() ? "" : compileOutput,
                stderr.isBlank() ? "" : stderr,
                message.isBlank() ? "" : message).trim();

        boolean success = (statusId == 3); // 3 = Accepted in Judge0
        return new ExecutionResult(true, success, statusDesc, stdout, combinedErr, timeMs);
    }

    private String encodeB64(String text) {
        return Base64.getEncoder().encodeToString((text == null ? "" : text).getBytes(StandardCharsets.UTF_8));
    }

    private String decodeB64(Object val) {
        if (val == null) return "";
        try {
            return new String(Base64.getDecoder().decode(String.valueOf(val).replaceAll("\\s+", "")), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            return String.valueOf(val);
        }
    }

    public record ExecutionResult(
            boolean configured,
            boolean success,
            String status,
            String stdout,
            String errorOutput,
            Integer executionTimeMs
    ) {
        public static ExecutionResult notConfigured(String msg) {
            return new ExecutionResult(false, false, "NOT_CONFIGURED", "", msg, null);
        }
        public static ExecutionResult error(String msg) {
            return new ExecutionResult(true, false, "ERROR", "", msg, null);
        }
    }
}
