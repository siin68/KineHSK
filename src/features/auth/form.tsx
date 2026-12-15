"use client";
import { GoogleButton } from "./google";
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
  google,
  message,
  guest,
}: {
  google: boolean;
  message: string;
  guest: boolean;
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
    formState: { isReady, isSubmitting, errors },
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
      <div className="auth-title">
        <h1>{heading}</h1>
        <p>
          {reset
            ? "Nhập mã đã lưu khi tạo tài khoản để tiếp tục."
            : guest
              ? "Tạo tài khoản mới để giữ tiến độ học thử của bạn."
              : creating
                ? "Lưu tiến độ và học trên mọi thiết bị."
                : "Tiếp tục hành trình tiếng Trung của bạn."}
        </p>
      </div>
      {message && <p role="alert">{message}</p>}
      {!reset && (
        <>
          <GoogleButton
            enabled={google}
            next={target}
            disabled={!isReady || isSubmitting}
          />
          <div className="separator">hoặc dùng email</div>
        </>
      )}
      <form
        method="post"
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
              redirectTo: target,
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
        <noscript>Bật JavaScript để đăng nhập an toàn.</noscript>
        <fieldset disabled={!isReady} className="stack">
          {creating && (
            <label>
              Tên hiển thị
              <input autoComplete="name" {...register("name")} />
            </label>
          )}
          <label>
            Email
            <input
              type="email"
              placeholder="ban@example.com"
              autoComplete="email"
              {...register("email")}
            />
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
                placeholder={
                  creating || reset ? "Ít nhất 10 ký tự" : "Nhập mật khẩu"
                }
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
            <Link className="textlink forgot" href={"/recovery" + query}>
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
        </fieldset>
      </form>
      <Link
        className="textlink switch-auth"
        href={(action === "login" ? "/register" : "/login") + query}
      >
        {action === "login"
          ? "Chưa có tài khoản? Đăng ký"
          : "Đã có tài khoản? Đăng nhập"}
      </Link>
    </>
  );
}
