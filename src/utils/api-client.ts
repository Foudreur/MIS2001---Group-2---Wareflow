// API Client configuration for mobile access
// Dynamically determines the API URL based on the current host

class ApiClient {
  private baseUrl: string;

  constructor() {
    // Determine the base URL dynamically
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;
    
    // For development, use the same host as the frontend
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      this.baseUrl = 'http://localhost:3004';
    } else {
      // For mobile/network access, use the same hostname as the frontend
      this.baseUrl = `${protocol}//${hostname}:3004`;
    }
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  async fetch(url: string, options: RequestInit = {}): Promise<Response> {
    const fullUrl = url.startsWith('http') ? url : `${this.baseUrl}${url}`;
    
    const defaultOptions: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    };

    return fetch(fullUrl, { ...defaultOptions, ...options });
  }

  async get(url: string, options: RequestInit = {}): Promise<Response> {
    return this.fetch(url, { ...options, method: 'GET' });
  }

  async post(url: string, data: any, options: RequestInit = {}): Promise<Response> {
    return this.fetch(url, {
      ...options,
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async put(url: string, data: any, options: RequestInit = {}): Promise<Response> {
    return this.fetch(url, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async delete(url: string, options: RequestInit = {}): Promise<Response> {
    return this.fetch(url, { ...options, method: 'DELETE' });
  }

  // Inventory-specific methods
  async createSale(saleData: any): Promise<Response> {
    return this.post('/api/sales', saleData);
  }

  async updateStock(productId: number, stockData: any): Promise<Response> {
    return this.put(`/api/products/${productId}/stock`, stockData);
  }
}

// Create a singleton instance
export const apiClient = new ApiClient();

// Export the base URL for direct use
export const BASE_URL = apiClient.getBaseUrl();