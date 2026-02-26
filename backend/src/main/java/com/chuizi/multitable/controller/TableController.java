package com.chuizi.multitable.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.chuizi.multitable.entity.Field;
import com.chuizi.multitable.entity.FormSubmission;
import com.chuizi.multitable.entity.FormTask;
import com.chuizi.multitable.entity.Table;
import com.chuizi.multitable.entity.TableRecord;
import com.chuizi.multitable.mapper.FormSubmissionMapper;
import com.chuizi.multitable.mapper.FormTaskMapper;
import com.chuizi.multitable.service.TableService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class TableController {

    @Autowired
    private TableService tableService;
    
    @Autowired
    private FormTaskMapper formTaskMapper;
    
    @Autowired
    private FormSubmissionMapper formSubmissionMapper;
    
    @Autowired
    private com.chuizi.multitable.mapper.FieldMapper fieldMapper;

    // ============ 表格管理 ============
    
    @PostMapping("/tables")
    public Table createTable(@RequestBody Table table) {
        tableService.save(table);
        return table;
    }

    @GetMapping("/tables")
    public List<Table> getTables() {
        return tableService.list();
    }

    @GetMapping("/tables/{id}")
    public Map<String, Object> getTableDetail(@PathVariable String id) {
        Map<String, Object> result = new HashMap<>();
        Table table = tableService.getById(id);
        List<Field> fields = tableService.getFieldsByTableId(id);
        result.put("table", table);
        result.put("fields", fields);
        return result;
    }

    @DeleteMapping("/tables/{id}")
    public void deleteTable(@PathVariable String id) {
        tableService.removeById(id);
    }

    // ============ 字段管理 ============
    
    @PostMapping("/tables/{id}/fields")
    public Field addField(@PathVariable String id, @RequestBody Field field) {
        return tableService.addField(id, field);
    }

    @PutMapping("/fields/{id}")
    public Field updateField(@PathVariable String id, @RequestBody Field field) {
        Field existing = fieldMapper.selectById(id);
        if (existing != null) {
            // 允许修改选项配置、必填属性、校验规则、联动规则
            existing.setOptions(field.getOptions());
            existing.setRequired(field.getRequired());
            existing.setValidation(field.getValidation());
            existing.setRules(field.getRules());
            fieldMapper.updateById(existing);
        }
        return existing;
    }

    @DeleteMapping("/fields/{id}")
    public void deleteField(@PathVariable String id) {
        tableService.deleteField(id);
    }

    // ============ 记录管理（增强筛选） ============
    
    @GetMapping("/tables/{id}/records")
    public Map<String, Object> getRecords(
            @PathVariable String id,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String filterField,
            @RequestParam(required = false) String filterValue,
            @RequestParam(required = false) String sortBy,
            @RequestParam(required = false) String sortOrder
    ) {
        return tableService.getRecordsPage(id, page, size, filterField, filterValue);
    }
    
    /**
     * 多字段高级筛选
     */
    @PostMapping("/tables/{id}/records/filter")
    public List<TableRecord> filterRecords(
            @PathVariable String id,
            @RequestBody Map<String, Object> body
    ) throws Exception {
        @SuppressWarnings("unchecked")
        List<Map<String, String>> filters = (List<Map<String, String>>) body.get("filters");
        String logic = (String) body.getOrDefault("logic", "AND");
        
        return tableService.filterRecords(id, filters, "AND".equals(logic));
    }

    @PostMapping("/tables/{id}/records")
    public TableRecord addRecord(@PathVariable String id, @RequestBody TableRecord record) {
        return tableService.addRecord(id, record);
    }

    @PutMapping("/records/{id}")
    public TableRecord updateRecord(@PathVariable String id, @RequestBody TableRecord record) {
        return tableService.updateRecord(id, record);
    }

    @DeleteMapping("/records/{id}")
    public void deleteRecord(@PathVariable String id) {
        tableService.deleteRecord(id);
    }

    // ============ 导出功能 ============
    
    @GetMapping("/tables/{id}/export")
    public void exportTable(@PathVariable String id, 
                           @RequestParam(defaultValue = "csv") String format,
                           jakarta.servlet.http.HttpServletResponse response) throws Exception {
        List<Field> fields = tableService.getFieldsByTableId(id);
        List<TableRecord> records = tableService.getRecords(id, new HashMap<>(), null, null);
        
        response.setContentType("text/csv;charset=UTF-8");
        response.setHeader("Content-Disposition", 
            "attachment; filename=\"" + java.net.URLEncoder.encode("表格数据.csv", "UTF-8") + "\"");
        
        StringBuilder sb = new StringBuilder();
        // 表头
        for (int i = 0; i < fields.size(); i++) {
            sb.append("\"").append(fields.get(i).getName()).append("\"");
            if (i < fields.size() - 1) sb.append(",");
        }
        sb.append("\n");
        
        // 数据
        com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
        for (TableRecord record : records) {
            Map<String, Object> data = mapper.readValue(record.getData(), Map.class);
            for (int i = 0; i < fields.size(); i++) {
                Object value = data.get(fields.get(i).getName());
                if (value instanceof List) {
                    value = String.join(";", (List<String>) value);
                }
                sb.append("\"").append(value != null ? value.toString() : "").append("\"");
                if (i < fields.size() - 1) sb.append(",");
            }
            sb.append("\n");
        }
        
        response.getWriter().write(sb.toString());
        response.getWriter().flush();
    }

    // ============ 填表任务管理 ============
    
    @PostMapping("/tasks")
    public Map<String, Object> createTask(@RequestBody Map<String, String> body) {
        Map<String, Object> result = new HashMap<>();
        
        FormTask task = new FormTask();
        task.setTableId(body.get("tableId"));
        task.setName(body.get("name"));
        task.setShareToken(UUID.randomUUID().toString().replace("-", ""));
        task.setStatus("active");
        
        String expireDays = body.get("expireDays");
        if (expireDays != null && !expireDays.isEmpty()) {
            try {
                int days = Integer.parseInt(expireDays);
                task.setExpireAt(LocalDateTime.now().plusDays(days));
            } catch (NumberFormatException e) {
                // 忽略
            }
        }
        
        formTaskMapper.insert(task);
        
        result.put("task", task);
        result.put("shareUrl", "/form/" + task.getShareToken());
        return result;
    }
    
    @GetMapping("/tasks")
    public List<FormTask> getTasks(@RequestParam(required = false) String tableId) {
        LambdaQueryWrapper<FormTask> wrapper = new LambdaQueryWrapper<>();
        if (tableId != null && !tableId.isEmpty()) {
            wrapper.eq(FormTask::getTableId, tableId);
        }
        wrapper.orderByDesc(FormTask::getCreatedAt);
        return formTaskMapper.selectList(wrapper);
    }
    
    @GetMapping("/tasks/{id}")
    public FormTask getTask(@PathVariable String id) {
        return formTaskMapper.selectById(id);
    }
    
    @PutMapping("/tasks/{id}")
    public FormTask updateTask(@PathVariable String id, @RequestBody Map<String, String> body) {
        FormTask task = formTaskMapper.selectById(id);
        if (task != null) {
            if (body.containsKey("status")) {
                task.setStatus(body.get("status"));
            }
            if (body.containsKey("name")) {
                task.setName(body.get("name"));
            }
            formTaskMapper.updateById(task);
        }
        return task;
    }
    
    @DeleteMapping("/tasks/{id}")
    public void deleteTask(@PathVariable String id) {
        formTaskMapper.deleteById(id);
    }
    
    @PostMapping("/tasks/{id}/submissions")
    public Map<String, Object> submitForm(@PathVariable String id, 
                                          @RequestBody Map<String, Object> body,
                                          @RequestHeader(required = false) String userAgent) {
        Map<String, Object> result = new HashMap<>();
        
        FormTask task = formTaskMapper.selectById(id);
        if (task == null || !"active".equals(task.getStatus())) {
            result.put("success", false);
            result.put("message", "填表任务不存在或已关闭");
            return result;
        }
        
        if (task.getExpireAt() != null && task.getExpireAt().isBefore(LocalDateTime.now())) {
            result.put("success", false);
            result.put("message", "填表任务已过期");
            return result;
        }
        
        FormSubmission submission = new FormSubmission();
        submission.setTaskId(id);
        submission.setTableId(task.getTableId());
        submission.setData(body.get("data") != null ? body.get("data").toString() : "{}");
        
        Map<String, String> clientInfo = new HashMap<>();
        clientInfo.put("userAgent", userAgent != null ? userAgent : "unknown");
        try {
            submission.setClientInfo(new com.fasterxml.jackson.databind.ObjectMapper()
                .writeValueAsString(clientInfo));
        } catch (Exception e) {
            submission.setClientInfo("{}");
        }
        
        formSubmissionMapper.insert(submission);
        
        // 同时添加到 records 表
        TableRecord record = new TableRecord();
        record.setTableId(task.getTableId());
        record.setData(body.get("data") != null ? body.get("data").toString() : "{}");
        tableService.addRecord(task.getTableId(), record);
        
        result.put("success", true);
        result.put("message", "提交成功");
        return result;
    }
    
    @GetMapping("/tasks/{id}/submissions")
    public List<FormSubmission> getSubmissions(@PathVariable String id) {
        LambdaQueryWrapper<FormSubmission> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(FormSubmission::getTaskId, id);
        wrapper.orderByDesc(FormSubmission::getSubmittedAt);
        return formSubmissionMapper.selectList(wrapper);
    }
    
    // ============ 移动端填表页面数据 ============
    
    @GetMapping("/form/{shareToken}")
    public Map<String, Object> getFormByToken(@PathVariable String shareToken) {
        Map<String, Object> result = new HashMap<>();
        
        LambdaQueryWrapper<FormTask> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(FormTask::getShareToken, shareToken);
        FormTask task = formTaskMapper.selectOne(wrapper);
        
        if (task == null || !"active".equals(task.getStatus())) {
            result.put("success", false);
            result.put("message", "填表链接无效或已关闭");
            return result;
        }
        
        if (task.getExpireAt() != null && task.getExpireAt().isBefore(LocalDateTime.now())) {
            result.put("success", false);
            result.put("message", "填表链接已过期");
            return result;
        }
        
        List<Field> fields = tableService.getFieldsByTableId(task.getTableId());
        Table table = tableService.getById(task.getTableId());
        
        result.put("success", true);
        result.put("task", task);
        result.put("table", table);
        result.put("fields", fields);
        return result;
    }
}
