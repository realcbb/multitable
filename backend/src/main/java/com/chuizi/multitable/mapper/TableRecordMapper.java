package com.chuizi.multitable.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.chuizi.multitable.entity.TableRecord;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface TableRecordMapper extends BaseMapper<TableRecord> {
    
    /**
     * 带筛选条件查询记录（不分页）
     */
    @Select("<script>" +
            "SELECT * FROM records WHERE table_id = #{tableId} AND deleted = 0 " +
            "<if test='filterField != null and filterValue != null'>" +
            "  AND JSON_UNQUOTE(JSON_EXTRACT(data, CONCAT('$.', #{filterField}))) LIKE CONCAT('%', #{filterValue}, '%') " +
            "</if>" +
            "ORDER BY created_at DESC" +
            "</script>")
    List<TableRecord> selectWithFilter(@Param("tableId") String tableId, 
                                       @Param("filterField") String filterField, 
                                       @Param("filterValue") String filterValue);
    
    /**
     * 分页查询记录
     */
    @Select("<script>" +
            "SELECT * FROM records WHERE table_id = #{tableId} AND deleted = 0 " +
            "<if test='filterField != null and filterValue != null'>" +
            "  AND JSON_UNQUOTE(JSON_EXTRACT(data, CONCAT('$.', #{filterField}))) LIKE CONCAT('%', #{filterValue}, '%') " +
            "</if>" +
            "ORDER BY created_at DESC " +
            "LIMIT #{offset}, #{size}" +
            "</script>")
    List<TableRecord> selectPage(@Param("tableId") String tableId,
                                 @Param("filterField") String filterField,
                                 @Param("filterValue") String filterValue,
                                 @Param("offset") int offset,
                                 @Param("size") int size);
    
    /**
     * 统计记录总数
     */
    @Select("<script>" +
            "SELECT COUNT(*) FROM records WHERE table_id = #{tableId} AND deleted = 0 " +
            "<if test='filterField != null and filterValue != null'>" +
            "  AND JSON_UNQUOTE(JSON_EXTRACT(data, CONCAT('$.', #{filterField}))) LIKE CONCAT('%', #{filterValue}, '%') " +
            "</if>" +
            "</script>")
    int countTotal(@Param("tableId") String tableId,
                   @Param("filterField") String filterField,
                   @Param("filterValue") String filterValue);
}
