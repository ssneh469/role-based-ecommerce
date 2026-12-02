export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '')

export type Role = 'user' | 'sales' | 'admin'
export type User = { id: string; name: string; email: string; role: Role }
export type Product = { _id: string; title: string; description: string; price: number; category: string; imageUrl?: string; imagePublicId?: string; sellerId: string | { _id: string; name?: string; email?: string } }
export type CartItem = { productId: Product | string; quantity: number }
export type Cart = { items: CartItem[] }
export type OrderItem = { productId: string; sellerId: string; title: string; price: number; quantity: number }
export type Order = { _id: string; userId: string; items: OrderItem[]; totalAmount: number; status: string; createdAt: string; razorpayOrderId: string }

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}

export async function api<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(options.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  let response: Response
  try { response = await fetch(`${API_URL}${path}`, { ...options, headers }) }
  catch { throw new ApiError(0, 'Could not reach the API. Check that the backend is running and VITE_API_URL is correct.') }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new ApiError(response.status, data.message || `Request failed (${response.status})`)
  return data as T
}
