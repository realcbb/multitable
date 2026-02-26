package com.chuizi.multitable.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("records")
public class TableRecord {
    @TableId(type = IdType.ASSIGN_UUID)
    private String id;
    
    private String tableId;
    
    private String data; // JSON string
    
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    
    @TableLogic
    private Integer deleted;
}
