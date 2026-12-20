import { HttpErrorResponse } from '@angular/common/http';

export function toErrorMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) return 'უცნობი შეცდომა';
  if (err.status === 0) return 'სერვერთან კავშირი ვერ დამყარდა';
  if (err.status === 401) return 'არასწორი მეილი ან პაროლი, ან სესია ამოიწურა';
  if (err.status === 403) return 'ამ მოქმედებაზე წვდომა არ გაქვთ';
  if (err.status === 429) return 'ძალიან ბევრი მოთხოვნა, სცადეთ მოგვიანებით';
  const body = err.error;
  if (typeof body === 'string' && body) return body;
  return body?.message ?? body?.detail ?? body?.title ?? err.message;
}
