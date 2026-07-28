import React from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2 } from "lucide-react";

import { useSignup } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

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

const signupSchema = z.object({
  username: z.string().min(3, { message: "اسم المستخدم يجب أن يكون 3 أحرف على الأقل" }),
  password: z.string().min(6, { message: "كلمة المرور يجب أن تكون 6 أحرف على الأقل" }),
  email: z.string().email({ message: "البريد الإلكتروني غير صحيح" }).optional().or(z.literal("")),
  department: z.string().optional(),
});

export default function Signup() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: { username: "", password: "", email: "", department: "" },
  });

  const { mutate: signup, isPending } = useSignup({
    mutation: {
      onSuccess: () => {
        toast({ title: "تم إنشاء الحساب بنجاح", description: "يمكنك الآن تسجيل الدخول" });
        setLocation("/");
      },
      onError: (error) => {
        toast({ title: "فشل إنشاء الحساب", description: error.data?.error || error.message || "حاول مرة أخرى", variant: "destructive" });
      },
    },
  });

  function onSubmit(values: z.infer<typeof signupSchema>) {
    signup({ data: values });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-[440px]">
        <div className="bg-white rounded-lg border border-border shadow-sm px-8 py-10">
          <div className="flex flex-col items-center text-center mb-8">
            <AqudiLogo variant="login" />
            <h1 className="text-xl font-bold text-foreground mt-6">تسجيل حساب جديد</h1>
            <p className="text-muted-foreground mt-2 text-sm leading-relaxed max-w-[280px]">
              منصة داخلية لمتابعة العقود وتحليل مستوى الامتثال والمخاطر
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-semibold text-foreground">اسم المستخدم</FormLabel>
                      <FormControl>
                        <Input placeholder="اسم المستخدم" {...field} className="h-11 bg-white border-border" dir="ltr" />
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
                        <Input type="password" placeholder="••••••••" {...field} className="h-11 bg-white border-border" dir="ltr" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-semibold text-foreground">البريد الإلكتروني (اختياري)</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="email@alinma.com" {...field} className="h-11 bg-white border-border" dir="ltr" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-semibold text-foreground">القسم / الإدارة (اختياري)</FormLabel>
                    <FormControl>
                      <Input placeholder="مثال: الشؤون القانونية" {...field} className="h-11 bg-white border-border" />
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
                إنشاء الحساب
              </Button>
            </form>
          </Form>

          <div className="mt-8 pt-6 border-t border-border text-center text-sm text-muted-foreground">
            لديك حساب بالفعل؟{" "}
            <Link href="/">
              <span className="font-semibold cursor-pointer text-foreground hover:underline">
                تسجيل الدخول
              </span>
            </Link>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-8">
          نظام إدارة العقود - داخلي
        </p>
      </div>
    </div>
  );
}
