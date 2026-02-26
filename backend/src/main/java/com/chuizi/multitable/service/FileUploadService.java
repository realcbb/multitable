package com.chuizi.multitable.service;

import com.chuizi.multitable.config.StorageProperties;
import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import io.minio.PutObjectArgs;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import jakarta.annotation.PostConstruct;
import java.io.File;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Slf4j
@Service
public class FileUploadService {

    @Autowired
    private StorageProperties properties;

    private MinioClient minioClient;

    @PostConstruct
    public void init() {
        if ("minio".equals(properties.getType())) {
            minioClient = MinioClient.builder()
                .endpoint(properties.getMinio().getEndpoint())
                .credentials(properties.getMinio().getAccessKey(), properties.getMinio().getSecretKey())
                .build();
            try {
                // 确保 bucket 存在
                boolean exists = minioClient.bucketExists(BucketExistsArgs.builder()
                    .bucket(properties.getMinio().getBucket())
                    .build());
                if (!exists) {
                    minioClient.makeBucket(MakeBucketArgs.builder()
                        .bucket(properties.getMinio().getBucket())
                        .build());
                    log.info("MinIO bucket 创建成功：{}", properties.getMinio().getBucket());
                }
            } catch (Exception e) {
                log.error("MinIO 初始化失败：{}", e.getMessage());
            }
        }
    }

    /**
     * 上传文件
     * @param file 上传的文件
     * @param dir 目录（images/voices）
     * @return 文件访问 URL
     */
    public String upload(MultipartFile file, String dir) {
        try {
            String filename = generateFilename(file.getOriginalFilename());
            
            if ("minio".equals(properties.getType())) {
                return uploadToMinio(file.getInputStream(), dir, filename);
            } else {
                return uploadToLocal(file, dir, filename);
            }
        } catch (Exception e) {
            log.error("文件上传失败：{}", e.getMessage());
            throw new RuntimeException("文件上传失败", e);
        }
    }

    private String uploadToLocal(MultipartFile file, String dir, String filename) throws Exception {
        String uploadDir = properties.getLocal().getPath() + "/" + dir;
        Path path = Paths.get(uploadDir);
        Files.createDirectories(path);
        
        Path filePath = path.resolve(filename);
        file.transferTo(filePath.toFile());
        
        return properties.getLocal().getBaseUrl() + "/" + dir + "/" + filename;
    }

    private String uploadToMinio(InputStream inputStream, String dir, String filename) throws Exception {
        String objectName = dir + "/" + filename;
        
        minioClient.putObject(PutObjectArgs.builder()
            .bucket(properties.getMinio().getBucket())
            .object(objectName)
            .stream(inputStream, inputStream.available(), -1)
            .contentType("image/jpeg") // 简化处理，实际应根据文件类型判断
            .build());
        
        return properties.getMinio().getEndpoint() + "/" + properties.getMinio().getBucket() + "/" + objectName;
    }

    private String generateFilename(String originalFilename) {
        String ext = "";
        if (originalFilename != null && originalFilename.contains(".")) {
            ext = originalFilename.substring(originalFilename.lastIndexOf("."));
        }
        return UUID.randomUUID().toString() + ext;
    }
}
