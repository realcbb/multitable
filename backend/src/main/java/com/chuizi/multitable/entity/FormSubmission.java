package com.chuizi.multitable.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("form_submissions")
public class FormSubmission {
    @TableId(type = IdType.ASSIGN_UUID)
    private String id;
    
    private String taskId;
    
    private String tableId;
    
    private String data; // JSON
    
    private String clientInfo; // JSON
    
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime submittedAt;
    
    @TableLogic
    private Integer deleted;
}
