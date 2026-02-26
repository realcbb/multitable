package com.chuizi.multitable.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("form_tasks")
public class FormTask {
    @TableId(type = IdType.ASSIGN_UUID)
    private String id;
    
    private String tableId;
    
    private String name;
    
    private String shareToken;
    
    private String status; // active, closed
    
    private LocalDateTime expireAt;
    
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    
    @TableLogic
    private Integer deleted;
}
