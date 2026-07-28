import React, { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Eye, Loader2 } from "lucide-react";

import { useLogin, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useBlindMode } from "@/contexts/BlindModeContext";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import AqudiLogo from "@/components/AqudiLogo";

const loginSchema = z.object({
  username: z.string().min(1, { message: "اسم المستخدم مطلوب" }),
  password: z.string().min(1, { message: "كلمة المرور مطلوبة" }),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { isBlindMode, toggleBlindMode, speak } = useBlindMode();

  useEffect(() => {
    if (!isBlindMode) return;
    const t = setTimeout(() => {
      speak(
        "صفحة تسجيل الدخول. أدخل اسم المستخدم وكلمة المرور ثم اضغط زر الدخول. للمساعدة بعد الدخول قل مساعدة."
      );
    }, 500);
    return () => clearTimeout(t);
  }, [isBlindMode]); // eslint-disable-line react-hooks/exhaustive-deps

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const { mutate: login, isPending } = useLogin({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        toast({ title: "تم تسجيل الدخول بنجاح" });
        // manager (hajer) → controller, everyone else → dashboard
        const role = (data as any)?.user?.role;
        setLocation(role === "manager" ? "/controller" : "/dashboard");
      },
      onError: (error) => {
        toast({
          title: "فشل تسجيل الدخول",
          description: error.data?.error || error.message || "تأكد من صحة بياناتك",
          variant: "destructive",
        });
      },
    },
  });

  function onSubmit(values: z.infer<typeof loginSchema>) {
    login({ data: values });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-[400px]">
        <div className="bg-white rounded-lg border border-border shadow-sm px-8 py-10">
          <div className="flex flex-col items-center text-center mb-8">
            <AqudiLogo variant="login" />
            <h1 className="text-xl font-bold text-foreground mt-6">نظام إدارة ومراجعة العقود</h1>
            <p className="text-muted-foreground mt-2 text-sm leading-relaxed max-w-[280px]">
              منصة داخلية لمتابعة العقود وتحليل مستوى الامتثال والمخاطر
            </p>
          </div>

          {/* Quick login buttons */}
          <div className="flex gap-2 mb-5">
            <button
              type="button"
              onClick={() => {
                form.setValue("username", "nasser");
                form.setValue("password", "1234");
              }}
              className="flex-1 py-2 rounded-md border border-primary/40 bg-primary/5 text-primary text-sm font-semibold hover:bg-primary/10 transition-colors"
            >
              👤 دخول كـ Admin
            </button>
            <button
              type="button"
              onClick={() => {
                form.setValue("username", "hajer");
                form.setValue("password", "123456");
              }}
              className="flex-1 py-2 rounded-md border border-amber-400/40 bg-amber-50 text-amber-700 text-sm font-semibold hover:bg-amber-100 transition-colors"
            >
              🔑 دخول كـ Hajer
            </button>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-semibold text-foreground">اسم المستخدم</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="أدخل اسم المستخدم"
                        {...field}
                        className="h-11 bg-white border-border"
                        dir="ltr"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-semibold text-foreground">كلمة المرور</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        {...field}
                        className="h-11 bg-white border-border"
                        dir="ltr"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full h-11 font-semibold mt-4 shadow-none bg-primary hover:bg-primary/90 text-white"
                disabled={isPending}
              >
                {isPending ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : null}
                دخول إلى النظام
              </Button>
            </form>
          </Form>

          <div className="mt-8 pt-6 border-t border-border text-center text-sm text-muted-foreground">
            ليس لديك حساب؟{" "}
            <Link href="/signup">
              <span className="font-semibold cursor-pointer text-foreground hover:underline">
                سجل الآن
              </span>
            </Link>
          </div>
        </div>

        {/* Blind Mode toggle */}
        <div className="flex justify-center mt-5">
          <button
            type="button"
            onClick={toggleBlindMode}
            aria-label={isBlindMode ? "إيقاف وضع إمكانية الوصول للمكفوفين" : "تفعيل وضع إمكانية الوصول للمكفوفين"}
            aria-pressed={isBlindMode}
            title="وضع المكفوفين (K)"
            className="flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all focus-visible:ring-2 focus-visible:ring-primary"
            style={
              isBlindMode
                ? { background: "hsl(43 72% 45%)", color: "#1a1a1a", borderColor: "hsl(43 72% 45%)" }
                : { background: "transparent", color: "hsl(var(--muted-foreground))", borderColor: "hsl(var(--border))" }
            }
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            {isBlindMode ? "وضع المكفوفين: مفعّل" : "تفعيل وضع المكفوفين"}
          </button>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          نظام إدارة العقود - داخلي
        </p>
      </div>
    </div>
  );
}
