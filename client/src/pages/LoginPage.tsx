import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError('');
    try {
      const user = await login(values.email, values.password);
      showToast(`Welcome back, ${user.name}!`);
      const redirectFrom = (location.state as { from?: string } | null)?.from;
      if (redirectFrom) {
        navigate(redirectFrom, { replace: true });
        return;
      }
      const dest =
        user.role === 'ADMIN' ? '/admin' : user.role === 'VENDOR' ? '/vendor' : '/customer';
      navigate(dest, { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Login failed'));
    }
  };

  const fillDemo = (email: string) => {
    setValue('email', email);
    setValue('password', 'FreshFlow@123');
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-[#E4E7DF] bg-white p-8 shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
          FreshFlow Account
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-[#202824]">Sign In</h1>
        <p className="mt-1 text-sm text-[#526058]">
          Access your marketplace orders, vendor store, or admin console.
        </p>

        {serverError && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="text-xs font-semibold text-[#202824]">
              Email Address
            </label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="login-email"
                type="email"
                {...register('email')}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#D8DDD3] py-2.5 pl-10 pr-4 text-sm focus:border-[#087F5B] focus:outline-none"
              />
            </div>
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="login-password" className="text-xs font-semibold text-[#202824]">
              Password
            </label>
            <div className="relative mt-1">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="login-password"
                type="password"
                {...register('password')}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#D8DDD3] py-2.5 pl-10 pr-4 text-sm focus:border-[#087F5B] focus:outline-none"
              />
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-[#087F5B] py-3 text-sm font-semibold text-white transition hover:bg-[#066448] disabled:opacity-50"
          >
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 rounded-2xl border border-[#E4E7DF] bg-[#FAFAF5] p-3.5">
          <p className="text-xs font-bold text-[#202824]">Quick Demo Credentials</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('customer@freshflow.demo')}
              className="rounded-lg border border-[#D8DDD3] bg-white px-2 py-1.5 text-xs font-semibold text-[#202824] hover:border-[#087F5B]"
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => fillDemo('vendor@freshflow.demo')}
              className="rounded-lg border border-[#D8DDD3] bg-white px-2 py-1.5 text-xs font-semibold text-[#202824] hover:border-[#087F5B]"
            >
              Vendor
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@freshflow.demo')}
              className="rounded-lg border border-[#D8DDD3] bg-white px-2 py-1.5 text-xs font-semibold text-[#202824] hover:border-[#087F5B]"
            >
              Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-[#526058]">
          Don’t have an account?{' '}
          <Link to="/register" className="font-semibold text-[#087F5B] hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
};
