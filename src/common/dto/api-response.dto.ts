export class ApiResponse<T = unknown> {
  responseMessage: string;
  responseData?: T;
  responseTime: string;

  constructor(responseMessage: string, responseData?: T) {
    this.responseMessage = responseMessage;
    this.responseData = responseData;
    this.responseTime = new Date().toISOString();
  }
}
