const getApiBaseUrl = (): string => '/api';

export const environment = {
  apiBaseUrl: getApiBaseUrl(),
  isProduction: import.meta.env.PROD,
  isDevelopment: import.meta.env.DEV,
};