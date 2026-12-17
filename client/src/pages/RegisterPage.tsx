import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Store, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

const registerSchema = z
  .object({
    role: z.enum(['CUSTOMER', 'VENDOR']),
    name: z.string().trim().min(2, 'Full name is required'),
    email: z.string().trim().email('Valid email address is required'),
    phone: z.string().trim().min(7, 'Phone number is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string(),
    businessName: z.string().optional(),
    businessAddress: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    pincode: z.string().optional(),
    gstOrLicenseNumber: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
  .superRefine((data, ctx) => {
    if (data.role === 'VENDOR') {
      (['businessName', 'businessAddress', 'city', 'state', 'pincode'] as const).forEach((f) => {
        if (!data[f] || !data[f]!.trim()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [f],
            message: 'Required for vendor registration',
          });
        }
      });
    }
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'VENDOR' ? 'VENDOR' : 'CUSTOMER';

  const { register: registerUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: initialRole },
  });

  const role = watch('role');

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError('');
    try {
      const user = await registerUser({
        role: values.role,
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
        businessName: values.businessName,
        businessAddress: values.businessAddress,
        city: values.city,
        state: values.state,
        pincode: values.pincode,
        gstOrLicenseNumber: values.gstOrLicenseNumber,
      });

      showToast(
        user.role === 'VENDOR'
          ? 'Vendor application submitted for admin approval!'
          : 'Welcome to FreshFlow!'
      );
      navigate(user.role === 'VENDOR' ? '/vendor' : '/customer', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Registration failed'));
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className="rounded-3xl border border-[#E4E7DF] bg-white p-8 shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
          Join FreshFlow
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-[#202824]">
          Create Your Account
        </h1>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setValue('role', 'CUSTOMER')}
            className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition ${
              role === 'CUSTOMER'
                ? 'border-[#087F5B] bg-[#E6F4EF] text-[#087F5B]'
                : 'border-[#D8DDD3] text-[#526058]'
            }`}
          >
            <User className="h-4 w-4" />
            <span>Customer</span>
          </button>
          <button
            type="button"
            onClick={() => setValue('role', 'VENDOR')}
            className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold transition ${
              role === 'VENDOR'
                ? 'border-[#087F5B] bg-[#E6F4EF] text-[#087F5B]'
                : 'border-[#D8DDD3] text-[#526058]'
            }`}
          >
            <Store className="h-4 w-4" />
            <span>Fruit Vendor</span>
          </button>
        </div>

        {serverError && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[#202824]">Full Name</label>
              <input
                {...register('name')}
                placeholder="Srinivasrao M."
                className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
              />
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
            </div>
            <div>
              <label className="text-xs font-semibold text-[#202824]">Phone Number</label>
              <input
                {...register('phone')}
                placeholder="+91 98765 43210"
                className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
              />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#202824]">Email Address</label>
            <input
              type="email"
              {...register('email')}
              placeholder="name@example.com"
              className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
            />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[#202824]">Password</label>
              <input
                type="password"
                {...register('password')}
                placeholder="Min 8 chars, 1 upper, 1 number"
                className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>
            <div>
              <label className="text-xs font-semibold text-[#202824]">Confirm Password</label>
              <input
                type="password"
                {...register('confirmPassword')}
                placeholder="Repeat password"
                className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          {role === 'VENDOR' && (
            <div className="space-y-4 rounded-2xl border border-[#087F5B]/20 bg-[#FAFAF5] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
                Vendor Store Details (Admin Approval Required)
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#202824]">Store / Orchard Name</label>
                  <input
                    {...register('businessName')}
                    className="mt-1 w-full rounded-xl border border-[#D8DDD3] bg-white px-3.5 py-2 text-sm focus:border-[#087F5B] focus:outline-none"
                  />
                  {errors.businessName && (
                    <p className="mt-1 text-xs text-red-600">{errors.businessName.message}</p>
                  )}
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#202824]">
                    FSSAI / Trade License (Optional)
                  </label>
                  <input
                    {...register('gstOrLicenseNumber')}
                    className="mt-1 w-full rounded-xl border border-[#D8DDD3] bg-white px-3.5 py-2 text-sm focus:border-[#087F5B] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#202824]">Business Address</label>
                <input
                  {...register('businessAddress')}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] bg-white px-3.5 py-2 text-sm focus:border-[#087F5B] focus:outline-none"
                />
                {errors.businessAddress && (
                  <p className="mt-1 text-xs text-red-600">{errors.businessAddress.message}</p>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-semibold text-[#202824]">City</label>
                  <input
                    {...register('city')}
                    className="mt-1 w-full rounded-xl border border-[#D8DDD3] bg-white px-3 py-2 text-sm focus:border-[#087F5B] focus:outline-none"
                  />
                  {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city.message}</p>}
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#202824]">State</label>
                  <input
                    {...register('state')}
                    className="mt-1 w-full rounded-xl border border-[#D8DDD3] bg-white px-3 py-2 text-sm focus:border-[#087F5B] focus:outline-none"
                  />
                  {errors.state && <p className="mt-1 text-xs text-red-600">{errors.state.message}</p>}
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#202824]">Pincode</label>
                  <input
                    {...register('pincode')}
                    className="mt-1 w-full rounded-xl border border-[#D8DDD3] bg-white px-3 py-2 text-sm focus:border-[#087F5B] focus:outline-none"
                  />
                  {errors.pincode && (
                    <p className="mt-1 text-xs text-red-600">{errors.pincode.message}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-[#087F5B] py-3 text-sm font-semibold text-white transition hover:bg-[#066448] disabled:opacity-50"
          >
            {isSubmitting
              ? 'Creating Account...'
              : role === 'VENDOR'
                ? 'Submit Vendor Application'
                : 'Create Customer Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#526058]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#087F5B] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};
