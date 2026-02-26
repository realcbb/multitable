package com.chuizi.multitable.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.chuizi.multitable.entity.Table;
import com.chuizi.multitable.entity.Field;
import com.chuizi.multitable.entity.TableRecord;
import com.chuizi.multitable.mapper.TableMapper;
import com.chuizi.multitable.mapper.FieldMapper;
import com.chuizi.multitable.mapper.TableRecordMapper;
import com.chuizi.multitable.service.TableService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class TableServiceImpl extends ServiceImpl<TableMapper, Table> implements TableService {

    @Autowired
    private FieldMapper fieldMapper;
    
    @Autowired
    private TableRecordMapper recordMapper;

    @Override
    public Table getTableWithFields(String tableId) {
        Table table = this.getById(tableId);
        return table;
    }

    @Override
    public List<Field> getFieldsByTableId(String tableId) {
        LambdaQueryWrapper<Field> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(Field::getTableId, tableId)
               .orderByAsc(Field::getOrderIndex);
        return fieldMapper.selectList(wrapper);
    }

    @Override
    @Transactional
    public Field addField(String tableId, Field field) {
        field.setTableId(tableId);
        List<Field> fields = getFieldsByTableId(tableId);
        int maxOrder = fields.stream()
                .mapToInt(f -> f.getOrderIndex() != null ? f.getOrderIndex() : 0)
                .max()
                .orElse(0);
        field.setOrderIndex(maxOrder + 1);
        fieldMapper.insert(field);
        return field;
    }

    @Override
    @Transactional
    public void deleteField(String fieldId) {
        fieldMapper.deleteById(fieldId);
    }

    @Override
    public List<TableRecord> getRecords(String tableId, Map<String, String> filters, String sortBy, String sortOrder) {
        String filterField = filters != null ? filters.get("filterField") : null;
        String filterValue = filters != null ? filters.get("filterValue") : null;
        
        // 使用 MySQL JSON 函数筛选
        return recordMapper.selectWithFilter(tableId, filterField, filterValue);
    }

    @Override
    @Transactional
    public TableRecord addRecord(String tableId, TableRecord record) {
        record.setTableId(tableId);
        recordMapper.insert(record);
        return record;
    }

    @Override
    @Transactional
    public TableRecord updateRecord(String recordId, TableRecord record) {
        record.setId(recordId);
        recordMapper.updateById(record);
        return recordMapper.selectById(recordId);
    }

    @Override
    @Transactional
    public void deleteRecord(String recordId) {
        recordMapper.deleteById(recordId);
    }
    
    @Override
    public List<TableRecord> filterRecords(String tableId, List<Map<String, String>> filters, boolean isAndLogic) throws Exception {
        // 先查所有记录
        List<TableRecord> allRecords = recordMapper.selectWithFilter(tableId, null, null);
        
        if (filters == null || filters.isEmpty()) {
            return allRecords;
        }
        
        ObjectMapper mapper = new ObjectMapper();
        List<TableRecord> result = new ArrayList<>();
        
        for (TableRecord record : allRecords) {
            Map<String, Object> data = mapper.readValue(record.getData(), Map.class);
            boolean match = isAndLogic; // AND: 初始为 true，OR: 初始为 false
            
            for (Map<String, String> filter : filters) {
                String field = filter.get("field");
                String operator = filter.get("operator");
                String value = filter.get("value");
                
                Object fieldValue = data.get(field);
                boolean fieldMatch = false;
                
                if (fieldValue == null || fieldValue.toString().isEmpty()) {
                    fieldMatch = "isEmpty".equals(operator);
                } else {
                    String fv = fieldValue.toString();
                    switch (operator) {
                        case "contains":
                            fieldMatch = fv.contains(value);
                            break;
                        case "equals":
                            fieldMatch = fv.equals(value);
                            break;
                        case "notEquals":
                            fieldMatch = !fv.equals(value);
                            break;
                        case "startsWith":
                            fieldMatch = fv.startsWith(value);
                            break;
                        case "endsWith":
                            fieldMatch = fv.endsWith(value);
                            break;
                        case "gt":
                            fieldMatch = compareValues(fv, value) > 0;
                            break;
                        case "gte":
                            fieldMatch = compareValues(fv, value) >= 0;
                            break;
                        case "lt":
                            fieldMatch = compareValues(fv, value) < 0;
                            break;
                        case "lte":
                            fieldMatch = compareValues(fv, value) <= 0;
                            break;
                        case "isNotEmpty":
                            fieldMatch = true;
                            break;
                    }
                }
                
                if (isAndLogic) {
                    match = match && fieldMatch;
                } else {
                    match = match || fieldMatch;
                }
            }
            
            if (match) {
                result.add(record);
            }
        }
        
        return result;
    }
    
    private int compareValues(String v1, String v2) {
        try {
            // 尝试数字比较
            double d1 = Double.parseDouble(v1);
            double d2 = Double.parseDouble(v2);
            return Double.compare(d1, d2);
        } catch (NumberFormatException e) {
            // 回退到字符串比较
            return v1.compareTo(v2);
        }
    }
    
    @Override
    public Map<String, Object> getRecordsPage(String tableId, int page, int size, String filterField, String filterValue) {
        int offset = (page - 1) * size;
        
        // 数据库分页查询
        List<TableRecord> records = recordMapper.selectPage(tableId, filterField, filterValue, offset, size);
        
        // 统计总数
        int total = recordMapper.countTotal(tableId, filterField, filterValue);
        
        Map<String, Object> result = new HashMap<>();
        result.put("data", records);
        result.put("total", total);
        result.put("page", page);
        result.put("size", size);
        
        return result;
    }
}
