package com.chuizi.multitable.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Data
@Component
@ConfigurationProperties(prefix = "storage")
public class StorageProperties {
    private String type = "local";
    private Local local = new Local();
    private Minio minio = new Minio();

    @Data
    public static class Local {
        private String path = "/app/uploads";
        private String baseUrl = "http://localhost:3000/uploads";
    }

    @Data
    public static class Minio {
        private String endpoint = "http://minio:9000";
        private String accessKey = "minioadmin";
        private String secretKey = "minioadmin";
        private String bucket = "multitable";
    }
}
