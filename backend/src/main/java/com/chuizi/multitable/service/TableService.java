package com.chuizi.multitable.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.chuizi.multitable.entity.Table;
import com.chuizi.multitable.entity.Field;
import com.chuizi.multitable.entity.TableRecord;
import java.util.List;
import java.util.Map;

public interface TableService extends IService<Table> {
    Table getTableWithFields(String tableId);
    List<Field> getFieldsByTableId(String tableId);
    Field addField(String tableId, Field field);
    void deleteField(String fieldId);
    List<TableRecord> getRecords(String tableId, Map<String, String> filters, String sortBy, String sortOrder);
    TableRecord addRecord(String tableId, TableRecord record);
    TableRecord updateRecord(String recordId, TableRecord record);
    void deleteRecord(String recordId);
    List<TableRecord> filterRecords(String tableId, List<Map<String, String>> filters, boolean isAndLogic) throws Exception;
    Map<String, Object> getRecordsPage(String tableId, int page, int size, String filterField, String filterValue);
}
