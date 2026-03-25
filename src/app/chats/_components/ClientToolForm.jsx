"use client";
import { useState } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Button,
  Input,
  Textarea,
  Select,
  SelectItem,
} from "@heroui/react";
import { Send } from "lucide-react";

export default function ClientToolForm({ args, onSubmit }) {
  const { title, fields } = args;
  const [formData, setFormData] = useState(() => {
    const initial = {};
    fields.forEach((f) => {
      initial[f.name] = f.defaultValue || "";
    });
    return initial;
  });
  const [submitted, setSubmitted] = useState(false);

  function handleChange(name, value) {
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    onSubmit(formData);
  }

  if (submitted) {
    return (
      <Card className="w-full">
        <CardBody className="bg-default-50 text-center text-sm text-gray-500">
          已提交
        </CardBody>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-sm font-medium pb-0">{title}</CardHeader>
      <CardBody>
        <form onSubmit={handleSubmit} className="space-y-3">
          {fields.map((field) => {
            if (field.type === "select") {
              return (
                <Select
                  key={field.name}
                  label={field.label}
                  placeholder={field.placeholder}
                  isRequired={field.required !== false}
                  selectedKeys={
                    formData[field.name] ? [formData[field.name]] : []
                  }
                  onSelectionChange={(keys) =>
                    handleChange(field.name, Array.from(keys)[0])
                  }
                  size="sm"
                >
                  {(field.options || []).map((opt) => (
                    <SelectItem key={opt}>{opt}</SelectItem>
                  ))}
                </Select>
              );
            }
            if (field.type === "textarea") {
              return (
                <Textarea
                  key={field.name}
                  label={field.label}
                  placeholder={field.placeholder}
                  isRequired={field.required !== false}
                  value={formData[field.name]}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  size="sm"
                />
              );
            }
            return (
              <Input
                key={field.name}
                label={field.label}
                placeholder={field.placeholder}
                type={field.type === "number" ? "number" : "text"}
                isRequired={field.required !== false}
                value={formData[field.name]}
                onChange={(e) => handleChange(field.name, e.target.value)}
                size="sm"
              />
            );
          })}
          <Button
            type="submit"
            color="primary"
            size="sm"
            className="w-full"
            startContent={<Send className="w-3 h-3" />}
          >
            提交
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}