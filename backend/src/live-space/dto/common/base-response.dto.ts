/**
 * [BaseResponseDto]
 * 모든 API 응답의 표준 규격입니다.
 */
export class BaseResponseDto<T = any> {
    // API 처리 성공 여부
    success: boolean;
  
    // 클라이언트에게 전달할 안내 메시지 (예: "등록이 완료되었습니다.")
    message: string;
  
    // 실제 데이터 필드 (Optional)
    data?: T;
  
    constructor(success: boolean, message: string, data?: T) {
      this.success = success;
      this.message = message;
      this.data = data;
    }
  }