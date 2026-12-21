export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone: string;
  role: 'client' | 'admin';
  privacyAccepted: boolean;
  createdAt: string;
  lastLoginAt?: string;
  notificationPreferences?: {
    priceChanges: boolean;
    newProperties: boolean;
    news: boolean;
  };
}

export interface FavoriteItem {
  propertyId: string;
  addedAt: string;
  priceAlert: boolean;
  lastNotifiedPrice: number;
}

export interface SavedSearchItem {
  id: string;
  title: string;
  operation: 'Todas' | 'Venta' | 'Alquiler';
  district: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  type: 'price_change' | 'new_property' | 'system' | 'welcome';
  title: string;
  message: string;
  propertyId?: string;
  oldPrice?: number;
  newPrice?: number;
  read: boolean;
  createdAt: string;
}

export type ActivityEventType =
  | 'register'
  | 'login'
  | 'property_view'
  | 'favorite_add'
  | 'favorite_remove'
  | 'price_alert_on'
  | 'price_alert_off'
  | 'property_search'
  | 'saved_search'
  | 'whatsapp_click'
  | 'opinion_submitted'
  | 'mortgage_calc'
  | 'article_read';

export interface UserActivityItem {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  eventType: ActivityEventType;
  summary: string;
  propertyId?: string;
  propertyTitle?: string;
  section?: string;
  durationSeconds?: number;
  zone?: string;
  operation?: string;
  propertyType?: string;
  budgetRange?: string;
  bedrooms?: string;
  mapsUrl?: string;
  rating?: number;
  createdAt: string;
}

export interface PropertySearchRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  phone?: string;
  operation: 'Comprar' | 'Alquilar' | 'Venta' | 'Alquiler';
  propertyType: string;
  zone: string;
  mapsUrl: string;
  currency: 'US$' | 'S/' | 'USD' | 'PEN';
  minBudget?: number;
  maxBudget?: number;
  budgetRange: string;
  bedrooms: string;
  bathrooms?: string;
  approxArea?: string;
  extras?: string;
  comments?: string;
  createdAt: string;
}

export type OpinionModerationStatus = 'pending' | 'approved' | 'hidden';
