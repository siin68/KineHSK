"use client";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { login } from "@/lib/validation";
import { signIn } from "next-auth/react";
import { Eye, EyeOff } from "lucide-react";
import { api } from "@/lib/client";
import { purge } from "@/features/lesson/local";
export function AccountForm({
  action,
  next,
}: {
  action: string;
  next: string;
}) {
  const creating = action === "register",
    reset = action === "recovery";
  const schema = login.extend({
    name: creating
      ? z.string().trim().min(1, "Hãy nhập tên.").max(64)
      : z.string().optional(),
    code: reset
      ? z.string().trim().min(20, "Mã khôi phục chưa đúng.")
      : z.string().optional(),
  });
  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const [visible, toggle] = useState(false),
    [error, set] = useState(""),
    [code, show] = useState("");
  const heading = creating
    ? "Tạo tài khoản"
    : reset
      ? "Đặt lại mật khẩu"
      : "Chào mừng trở lại";
  const target = next === "/dashboard" && creating ? "/onboarding" : next;
  const query = "?next=" + encodeURIComponent(next);
  if (code)
    return (
      <div className="stack">
        <h2>Lưu mã khôi phục</h2>
        <p>
          Cất mã ở nơi riêng tư. Mã chỉ hiển thị lần này và dùng để đặt mật khẩu
          mới.
        </p>
        <code className="break-all">{code}</code>
        <a className="btn" href={target}>
          Đã lưu, tiếp tục
        </a>
      </div>
    );
  return (
    <>
      <h1>{heading}</h1>
      <form
        className="stack"
        onSubmit={handleSubmit(async (data) => {
          set("");
          try {
            const result =
              creating || reset
                ? await api<{ code: string }>(action, data)
                : null;

            const r = await signIn("credentials", {
              email: data.email,
              password: data.password,
              redirect: false,
            });
            if (!r?.ok || r.error) throw Error();
            await purge().catch(() => {});
            if (result) show(result.code);
            else location.assign(target);
          } catch {
            set("Chưa thể xác thực. Kiểm tra thông tin và thử lại.");
          }
        })}
      >
        {creating && (
          <label>
            Tên hiển thị
            <input autoComplete="name" {...register("name")} />
          </label>
        )}
        <label>
          Email
          <input type="email" autoComplete="email" {...register("email")} />
        </label>
        {reset && (
          <label>
            Mã khôi phục
            <input autoComplete="off" {...register("code")} />
          </label>
        )}
        <label>
          {reset ? "Mật khẩu mới" : "Mật khẩu"}
          <span className="password">
            <input
              type={visible ? "text" : "password"}
              placeholder="Ít nhất 10 ký tự"
              autoComplete={
                creating || reset ? "new-password" : "current-password"
              }
              {...register("password")}
            />
            <button
              type="button"
              className="icon"
              aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              onClick={() => toggle(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </span>
        </label>
        {Object.values(errors).map((e, i) => (
          <small key={i} role="alert">
            {e.message}
          </small>
        ))}
        {error && <p role="alert">{error}</p>}
        {action === "login" && (
          <Link className="textlink" href={"/recovery" + query}>
            Quên mật khẩu?
          </Link>
        )}
        <button className="btn" disabled={isSubmitting}>
          {isSubmitting
            ? "Đang xử lý…"
            : action === "login"
              ? "Đăng nhập"
              : heading}
        </button>
      </form>
      <Link
        className="textlink"
        href={(action === "login" ? "/register" : "/login") + query}
      >
        {action === "login"
          ? "Chưa có tài khoản? Đăng ký"
          : "Đã có tài khoản? Đăng nhập"}
      </Link>
    </>
  );
}
