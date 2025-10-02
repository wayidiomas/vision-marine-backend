import { z } from 'zod';

// B2C Registration schema (self-service)
export const registerSchema = z.object({
  email: z
    .string()
    .email('Digite um email válido')
    .min(1, 'Email é obrigatório'),
  password: z
    .string()
    .min(8, 'Senha deve ter pelo menos 8 caracteres')
    .max(100, 'Senha não pode exceder 100 caracteres')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Senha deve conter pelo menos uma letra minúscula, uma maiúscula e um número'
    ),
  nome: z
    .string()
    .min(2, 'Nome completo é obrigatório')
    .max(255, 'Nome não pode exceder 255 caracteres')
    .regex(/^[a-zA-ZÀ-ÿ\s'-]+$/, 'Nome pode conter apenas letras, espaços, hífens e apostrofes'),
  telefone: z
    .string()
    .regex(/^\+?[\d\s\-\(\)]+$/, 'Digite um telefone válido')
    .min(10, 'Telefone deve ter pelo menos 10 dígitos')
    .max(20, 'Telefone não pode exceder 20 caracteres')
    .optional()
    .or(z.literal('')),
  terms: z
    .boolean()
    .refine(val => val === true, 'Você deve aceitar os termos e condições'),
});

// Admin user creation schema (B2B flow)
export const createUserSchema = z.object({
  email: z
    .string()
    .email('Digite um email válido')
    .min(1, 'Email é obrigatório'),
  password: z
    .string()
    .min(8, 'Senha deve ter pelo menos 8 caracteres')
    .max(100, 'Senha não pode exceder 100 caracteres'),
  nome: z
    .string()
    .min(2, 'Nome é obrigatório')
    .max(255, 'Nome não pode exceder 255 caracteres'),
  tipo_usuario: z
    .enum(['aluno', 'colaborador', 'professor', 'admin_empresa'], {
      errorMap: () => ({ message: 'Tipo de usuário inválido' })
    }),
  empresa_id: z
    .string()
    .uuid('ID da empresa deve ser um UUID válido')
    .optional(),
  role_id: z
    .string()
    .uuid('ID do perfil deve ser um UUID válido'),
  telefone: z
    .string()
    .regex(/^\+?[\d\s\-\(\)]+$/, 'Digite um telefone válido')
    .optional()
    .or(z.literal('')),
  send_invite_email: z
    .boolean()
    .optional()
    .default(true),
});

// Refresh token schema
export const refreshTokenSchema = z.object({
  refreshToken: z
    .string()
    .min(1, 'Refresh token is required'),
});

// Password reset request schema
export const passwordResetRequestSchema = z.object({
  email: z
    .string()
    .email('Please enter a valid email address')
    .min(1, 'Email is required'),
});

// Password reset schema
export const passwordResetSchema = z.object({
  token: z
    .string()
    .min(1, 'Reset token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(100, 'Password must not exceed 100 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one lowercase letter, one uppercase letter, and one number'
    ),
});

// Email verification schema
export const emailVerificationSchema = z.object({
  token: z
    .string()
    .min(1, 'Verification token is required'),
});

// Change password schema (for authenticated users)
export const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(100, 'Password must not exceed 100 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one lowercase letter, one uppercase letter, and one number'
    ),
});

// Update profile schema
export const updateProfileSchema = z.object({
  nome: z
    .string()
    .min(2, 'Nome é obrigatório')
    .max(255, 'Nome não pode exceder 255 caracteres')
    .regex(/^[a-zA-ZÀ-ÿ\s'-]+$/, 'Nome pode conter apenas letras, espaços, hífens e apostrofes')
    .optional(),
  telefone: z
    .string()
    .regex(/^\+?[\d\s\-\(\)]+$/, 'Digite um telefone válido')
    .min(10, 'Telefone deve ter pelo menos 10 dígitos')
    .max(20, 'Telefone não pode exceder 20 caracteres')
    .optional()
    .or(z.literal('')),
  avatar_url: z
    .string()
    .url('URL do avatar deve ser válida')
    .optional()
    .or(z.literal('')),
  data_nascimento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD')
    .optional(),
});

// Type exports
export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type PasswordResetRequestInput = z.infer<typeof passwordResetRequestSchema>;
export type PasswordResetInput = z.infer<typeof passwordResetSchema>;
export type EmailVerificationInput = z.infer<typeof emailVerificationSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;