import axios, { CanceledError } from 'axios';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';
class ApiClient {
    constructor() {
        Object.defineProperty(this, "client", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "publicClient", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: void 0
        });
        Object.defineProperty(this, "accessToken", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: null
        });
        Object.defineProperty(this, "refreshToken", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: null
        });
        Object.defineProperty(this, "sessionVersion", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 0
        });
        Object.defineProperty(this, "isRefreshing", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: false
        });
        Object.defineProperty(this, "failedQueue", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: []
        });
        this.publicClient = axios.create({
            baseURL: API_BASE_URL,
            headers: {
                'Content-Type': 'application/json',
            },
            withCredentials: true,
        });
        this.client = axios.create(this.publicClient.defaults);
        this.setupInterceptors();
        this.loadTokensFromStorage();
    }
    setupInterceptors() {
        // Request interceptor: attach access token
        this.client.interceptors.request.use((config) => {
            config.sessionVersion ?? (config.sessionVersion = this.sessionVersion);
            this.assertCurrentSession(config.sessionVersion);
            if (this.accessToken && config.headers) {
                config.headers.Authorization = `Bearer ${this.accessToken}`;
            }
            return config;
        }, (error) => { throw error; }, { synchronous: true });
        // Response interceptor: handle 401 and token refresh
        this.client.interceptors.response.use((response) => {
            const { sessionVersion } = response.config;
            this.assertCurrentSession(sessionVersion);
            return response;
        }, async (error) => {
            const originalRequest = error.config;
            const sessionVersion = originalRequest?.sessionVersion;
            if (sessionVersion !== undefined) {
                this.assertCurrentSession(sessionVersion);
            }
            if (error.response?.status === 401 &&
                originalRequest &&
                sessionVersion === this.sessionVersion &&
                this.refreshToken &&
                !originalRequest._retry) {
                originalRequest._retry = true;
                if (this.isRefreshing) {
                    // Queue the request until refresh completes
                    return new Promise((resolve, reject) => {
                        this.failedQueue.push({ resolve, reject });
                    })
                        .then((token) => {
                        this.assertCurrentSession(sessionVersion);
                        if (originalRequest.headers) {
                            originalRequest.headers.Authorization = `Bearer ${token}`;
                        }
                        return this.client(originalRequest);
                    });
                }
                this.isRefreshing = true;
                try {
                    const newAccessToken = await this.refreshAccessToken(this.refreshToken, sessionVersion);
                    this.assertCurrentSession(sessionVersion);
                    this.processQueue(null, newAccessToken);
                    if (originalRequest.headers) {
                        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
                    }
                    return this.client(originalRequest);
                }
                catch (refreshError) {
                    this.assertCurrentSession(sessionVersion);
                    this.processQueue(refreshError, null);
                    this.clearTokens();
                    // Redirect to login on refresh failure
                    if (typeof window !== 'undefined') {
                        window.location.href = '/auth?session=expired';
                    }
                    return Promise.reject(refreshError);
                }
                finally {
                    if (sessionVersion === this.sessionVersion) {
                        this.isRefreshing = false;
                    }
                }
            }
            return Promise.reject(error);
        });
    }
    async refreshAccessToken(refreshToken, sessionVersion) {
        const response = await this.publicClient.post('/auth/refresh', { refresh_token: refreshToken });
        this.assertCurrentSession(sessionVersion);
        this.accessToken = response.data.access_token;
        this.refreshToken = response.data.refresh_token;
        this.saveTokensToStorage();
        return this.accessToken;
    }
    processQueue(error, token) {
        this.failedQueue.forEach(({ resolve, reject }) => {
            if (error) {
                reject(error);
            }
            else if (token) {
                resolve(token);
            }
        });
        this.failedQueue = [];
    }
    loadTokensFromStorage() {
        if (typeof window !== 'undefined') {
            this.accessToken = localStorage.getItem('paysplit_access_token');
            this.refreshToken = localStorage.getItem('paysplit_refresh_token');
        }
    }
    saveTokensToStorage() {
        if (typeof window !== 'undefined') {
            if (this.accessToken) {
                localStorage.setItem('paysplit_access_token', this.accessToken);
            }
            else {
                localStorage.removeItem('paysplit_access_token');
            }
            if (this.refreshToken) {
                localStorage.setItem('paysplit_refresh_token', this.refreshToken);
            }
            else {
                localStorage.removeItem('paysplit_refresh_token');
            }
        }
    }
    assertCurrentSession(sessionVersion) {
        if (sessionVersion !== this.sessionVersion) {
            throw new CanceledError('The authentication session changed.');
        }
    }
    invalidateSession() {
        this.sessionVersion += 1;
        this.isRefreshing = false;
        this.processQueue(new CanceledError('The authentication session changed.'), null);
    }
    clearTokens() {
        this.invalidateSession();
        this.accessToken = null;
        this.refreshToken = null;
        this.saveTokensToStorage();
    }
    setTokens(accessToken, refreshToken) {
        this.invalidateSession();
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        this.saveTokensToStorage();
    }
    clearAuth() {
        this.clearTokens();
    }
    getAccessToken() {
        return this.accessToken;
    }
    isAuthenticated() {
        return !!this.accessToken;
    }
    // Auth endpoints
    async register(data) {
        const response = await this.publicClient.post('/auth/register', data);
        return response.data;
    }
    async verifyEmail(token) {
        const { data } = await this.publicClient.post('/auth/verify-email', { token });
        if (data.session) {
            this.setTokens(data.session.access_token, data.session.refresh_token);
        }
        return data;
    }
    async verifyEmailOtp(email, code) {
        const { data } = await this.publicClient.post('/auth/verify-email-otp', { email, code });
        if (data.session) {
            this.setTokens(data.session.access_token, data.session.refresh_token);
        }
        return data;
    }
    async resendVerification(email) {
        const response = await this.publicClient.post('/auth/resend-verification', { email });
        return response.data;
    }
    async login(email, password) {
        const response = await this.publicClient.post('/auth/login', { email, password });
        this.setTokens(response.data.access_token, response.data.refresh_token);
        return response.data;
    }
    async logout() {
        const refreshToken = this.refreshToken;
        this.clearAuth();
        if (refreshToken) {
            try {
                await this.publicClient.post('/auth/logout', { refresh_token: refreshToken });
            }
            catch {
                // Local sign-out still succeeds if the server is unreachable.
            }
        }
    }
    async forgotPassword(email) {
        const response = await this.publicClient.post('/auth/forgot-password', { email });
        return response.data;
    }
    async resetPassword(token, newPassword) {
        const response = await this.publicClient.post('/auth/reset-password', {
            token,
            new_password: newPassword,
            confirm_password: newPassword,
        });
        return response.data;
    }
    async changePassword(currentPassword, newPassword, confirmPassword) {
        const { data } = await this.client.post('/auth/change-password', {
            current_password: currentPassword,
            new_password: newPassword,
            confirm_password: confirmPassword,
        });
        // The server revoked every earlier session, including this one's refresh token.
        this.setTokens(data.access_token, data.refresh_token);
    }
    async getMe() {
        const response = await this.client.get('/auth/me');
        return response.data;
    }
    // Generic request methods for other modules
    get(url, config) {
        return this.client.get(url, config).then((r) => r.data);
    }
    post(url, data, config) {
        return this.client.post(url, data, config).then((r) => r.data);
    }
    put(url, data, config) {
        return this.client.put(url, data, config).then((r) => r.data);
    }
    patch(url, data, config) {
        return this.client.patch(url, data, config).then((r) => r.data);
    }
    delete(url, config) {
        return this.client.delete(url, config).then((r) => r.data);
    }
}
// Export singleton instance
export const apiClient = new ApiClient();
export default apiClient;
