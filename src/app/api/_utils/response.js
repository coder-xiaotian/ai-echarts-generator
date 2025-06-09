import { NextResponse } from "next/server";

export default class ApiResponse {
  static success(data) {
    return NextResponse.json({
      code: 1,
      data,
    });
  }

  static error(msg, code = 0) {
    return NextResponse.json({
      code,
      msg,
    });
  }
}
