"use client";

import { useState, useCallback } from "react";
import { Button, Card, CardBody } from "@heroui/react";
import { Upload, FileText, Table, Database } from "lucide-react";
import Papa from "papaparse";
import * as XLSX from "xlsx";

export default function DataUploader({ onDataLoad }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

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

  const handleFile = useCallback(
    async (file) => {
      setIsLoading(true);
      setError(null);

      try {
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

        onDataLoad(data);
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
      { 月份: "1月", 销售额: 12000, 利润: 3000 },
      { 月份: "2月", 销售额: 15000, 利润: 4500 },
      { 月份: "3月", 销售额: 18000, 利润: 6000 },
      { 月份: "4月", 销售额: 22000, 利润: 7500 },
      { 月份: "5月", 销售额: 25000, 利润: 9000 },
      { 月份: "6月", 销售额: 28000, 利润: 10500 },
    ];
    onDataLoad(sample);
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
    </div>
  );
}
