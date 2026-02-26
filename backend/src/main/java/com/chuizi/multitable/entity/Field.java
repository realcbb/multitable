package com.chuizi.multitable.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@TableName("fields")
public class Field {
    @TableId(type = IdType.ASSIGN_UUID)
    private String id;
    
    private String tableId;
    
    private String name;
    
    private String type; // text, number, date, single_select, multi_select, image, voice
    
    private String options; // JSON string for select options
    
    @TableField("order_index")
    private Integer orderIndex;
    
    private Integer required; // 0-非必填，1-必填
    
    private String validation; // JSON string: {"pattern": "phone", "min": 1, "max": 100}
    
    private String rules; // JSON string: 联动规则 [{"action": "show", "fieldId": "xxx", "conditions": []}]
    
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    
    @TableLogic
    private Integer deleted;
}
