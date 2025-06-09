"use client";

import { useState, useCallback } from "react";
import { Button, Card, CardBody, Badge } from "@heroui/react";
import { Upload, FileText, Table, Database } from "lucide-react";
import Papa from "papaparse";
import * as XLSX from "xlsx";

// 文件大小限制 (5MB)
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export default function DataUploader({ onDataLoad }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  // 格式化文件大小显示
  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // 检查文件大小
  const validateFileSize = (file) => {
    if (file.size > MAX_FILE_SIZE) {
      throw new Error(
        `文件大小超出限制。文件大小: ${formatFileSize(
          file.size
        )}，最大允许: ${formatFileSize(MAX_FILE_SIZE)}`
      );
    }
  };

  const parseCSV = (file) => {
    return new Promise((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.errors.length > 0) {
            reject(new Error("CSV解析错误: " + results.errors[0].message));
          } else {
            resolve(results.data);
          }
        },
        error: (error) => reject(error),
      });
    });
  };

  const parseExcel = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: "array" });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          resolve(jsonData);
        } catch (error) {
          reject(new Error("Excel解析错误: " + error.message));
        }
      };
      reader.onerror = () => reject(new Error("文件读取失败"));
      reader.readAsArrayBuffer(file);
    });
  };

  const parseJSON = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const jsonData = JSON.parse(e.target.result);
          if (Array.isArray(jsonData)) {
            resolve(jsonData);
          } else {
            reject(new Error("JSON文件必须包含数组格式的数据"));
          }
        } catch (error) {
          reject(new Error("JSON解析错误: " + error.message));
        }
      };
      reader.onerror = () => reject(new Error("文件读取失败"));
      reader.readAsText(file);
    });
  };

  // 将对象数组转换为二维数组
  const convertToMatrix = (data) => {
    if (!data || data.length === 0) {
      return [];
    }

    // 获取所有列名作为第一行
    const columns = Object.keys(data[0]);
    const matrix = [columns];

    // 添加数据行
    data.forEach((row) => {
      const rowData = columns.map((col) => {
        const value = row[col];
        // 尝试转换为数字，如果失败则保持原值
        const numValue = Number(value);
        return !isNaN(numValue) && value !== "" ? numValue : value;
      });
      matrix.push(rowData);
    });

    return matrix;
  };

  const handleFile = useCallback(
    async (file) => {
      setIsLoading(true);
      setError(null);

      try {
        validateFileSize(file);

        let data;
        const fileExtension = file.name.split(".").pop().toLowerCase();

        switch (fileExtension) {
          case "csv":
            data = await parseCSV(file);
            break;
          case "xlsx":
          case "xls":
            data = await parseExcel(file);
            break;
          case "json":
            data = await parseJSON(file);
            break;
          default:
            throw new Error(
              "不支持的文件格式。请上传 CSV、Excel 或 JSON 文件。"
            );
        }

        if (!data || data.length === 0) {
          throw new Error("文件中没有找到有效数据");
        }

        // 转换为二维数组格式
        const matrixData = convertToMatrix(data);
        setData(matrixData);

        // 转换为Data URL (Base64)
        const jsonString = JSON.stringify(matrixData);
        const base64 = btoa(unescape(encodeURIComponent(jsonString)));
        const dataURL = `data:application/json;base64,${base64}`;

        onDataLoad({
          name: file.name,
          contentType: "application/json",
          url: dataURL,
        });
      } catch (error) {
        setError(error.message);
      } finally {
        setIsLoading(false);
      }
    },
    [onDataLoad]
  );

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        handleFile(files[0]);
      }
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileInput = useCallback(
    (e) => {
      const file = e.target.files[0];
      if (file) {
        handleFile(file);
      }
    },
    [handleFile]
  );

  const sampleData = () => {
    const sample = [
      ["月份", "销售额", "利润"],
      ["1月", 12000, 3000],
      ["2月", 15000, 4500],
      ["3月", 18000, 6000],
      ["4月", 22000, 7500],
      ["5月", 25000, 9000],
      ["6月", 28000, 10500],
    ];
    setData(sample);

    // 转换为Data URL (Base64)
    const jsonString = JSON.stringify(sample);
    const base64 = btoa(unescape(encodeURIComponent(jsonString)));
    const dataURL = `data:application/json;base64,${base64}`;

    onDataLoad({
      name: "示例数据.json",
      contentType: "application/json",
      url: dataURL,
    });
  };

  return (
    <div className="space-y-4">
      {/* 拖拽上传区域 */}
      <Card
        className={`border-2 border-dashed transition-colors cursor-pointer ${
          isDragging
            ? "border-primary bg-primary-50 dark:bg-primary-900/20"
            : "border-gray-300 dark:border-gray-600 hover:border-primary"
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <CardBody className="p-8 text-center">
          {isLoading ? (
            <div className="space-y-3">
              <Database className="w-8 h-8 mx-auto animate-pulse text-primary" />
              <p className="text-sm text-gray-600 dark:text-gray-300">
                正在解析文件...
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <Upload
                className={`w-12 h-12 mx-auto ${
                  isDragging ? "text-primary" : "text-gray-400"
                }`}
              />
              <div>
                <p className="text-lg font-medium mb-2">拖拽文件到此处或</p>
                <Button
                  color="primary"
                  variant="flat"
                  onClick={() => document.getElementById("file-input").click()}
                >
                  选择文件
                </Button>
                <input
                  id="file-input"
                  type="file"
                  accept=".csv,.xlsx,.xls,.json"
                  onChange={handleFileInput}
                  className="hidden"
                />
              </div>
              <p className="text-sm text-gray-500">
                支持 CSV、Excel (.xlsx/.xls)、JSON 格式
              </p>
            </div>
          )}
        </CardBody>
      </Card>

      {/* 示例数据按钮 */}
      <div className="flex justify-center">
        <Button
          color="secondary"
          variant="bordered"
          size="sm"
          startContent={<Table className="w-4 h-4" />}
          onClick={sampleData}
        >
          使用示例数据
        </Button>
      </div>

      {/* 错误信息 */}
      {error && (
        <Card className="border-danger-200 bg-danger-50 dark:bg-danger-900/20">
          <CardBody className="p-4">
            <div className="flex gap-2 items-start">
              <FileText className="w-4 h-4 text-danger-500 mt-0.5" />
              <p className="text-sm text-danger-600 dark:text-danger-400">
                {error}
              </p>
            </div>
          </CardBody>
        </Card>
      )}

      {/* 支持格式说明 */}
      <div className="text-xs text-gray-500 space-y-1">
        <p>
          <strong>CSV:</strong> 逗号分隔值文件，第一行应为列标题
        </p>
        <p>
          <strong>Excel:</strong> .xlsx 或 .xls 文件，将读取第一个工作表
        </p>
        <p>
          <strong>JSON:</strong> 数组格式的JSON文件，每个对象代表一行数据
        </p>
      </div>

      {data && (
        <div className="mt-4 p-3 bg-success-50 dark:bg-success-900/20 rounded-lg">
          <p className="text-sm text-success-600 dark:text-success-400">
            ✅ 数据已加载：{data.length - 1} 行 x {data[0]?.length || 0} 列
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {(data[0] || []).slice(0, 5).map((key, index) => (
              <Badge key={index} variant="flat" size="sm">
                {key}
              </Badge>
            ))}
            {(data[0]?.length || 0) > 5 && (
              <Badge variant="flat" size="sm">
                +{data[0].length - 5}
              </Badge>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
