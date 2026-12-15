"use client";
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="cover">
      <section className="envelope">
        <h2>Chưa thể tải dữ liệu</h2>
        <p>
          Vui lòng thử lại. Nếu bạn đang cài đặt website, hãy kiểm tra cấu hình
          Supabase.
        </p>
        <button className="primary" onClick={reset}>
          Thử lại
        </button>
      </section>
    </main>
  );
}
