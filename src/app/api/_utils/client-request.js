import Axios from "axios";
import { addToast } from "@heroui/react";

const instance = Axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

instance.interceptors.response.use(
  (res) => {
    if (res.data.code !== 1) {
      addToast({
        title: "错误",
        description: res.data.msg,
        color: "danger",
      });
      return Promise.reject(new Error(res.data.msg || "请求失败"));
    }
    return res.data.data ?? null;
  },
  (error) => {
    const { response } = error;
    addToast({
      title: "错误",
      description: response?.data?.msg || "未知错误！",
      color: "danger",
    });
    return Promise.reject(response?.data);
  }
);

export default instance;
