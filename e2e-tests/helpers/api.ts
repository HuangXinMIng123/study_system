/**
 * API交互辅助工具类
 * 
 * 提供HTTP请求、响应验证、性能测量等API相关功能
 * 需求覆盖: 10.1, 10.2, 10.3, 10.4, 10.5
 */

import { Page, APIResponse } from '@playwright/test';

export interface APIRequestOptions {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE';
    url: string;
    data?: any;
    headers?: Record<string, string>;
    token?: string;
}

export interface APIResponseData {
    status: number;
    statusText: string;
    headers: Record<string, string>;
    body: any;
    responseTime: number;
}

export class APIHelper {
    private baseURL: string;

    constructor(baseURL: string) {
        this.baseURL = baseURL;
    }

    /**
     * 发送GET请求
     * @param endpoint API端点
     * @param token 认证token
     * @returns API响应数据
     */
    async get(endpoint: string, token?: string): Promise<APIResponseData> {
        return this.request({
            method: 'GET',
            url: `${this.baseURL}${endpoint}`,
            token
        });
    }

    /**
     * 发送POST请求
     * @param endpoint API端点
     * @param data 请求数据
     * @param token 认证token
     * @returns API响应数据
     */
    async post(endpoint: string, data: any, token?: string): Promise<APIResponseData> {
        return this.request({
            method: 'POST',
            url: `${this.baseURL}${endpoint}`,
            data,
            token
        });
    }

    /**
     * 发送PUT请求
     * @param endpoint API端点
     * @param data 请求数据
     * @param token 认证token
     * @returns API响应数据
     */
    async put(endpoint: string, data: any, token?: string): Promise<APIResponseData> {
        return this.request({
            method: 'PUT',
            url: `${this.baseURL}${endpoint}`,
            data,
            token
        });
    }

    /**
     * 发送DELETE请求
     * @param endpoint API端点
     * @param token 认证token
     * @returns API响应数据
     */
    async delete(endpoint: string, token?: string): Promise<APIResponseData> {
        return this.request({
            method: 'DELETE',
            url: `${this.baseURL}${endpoint}`,
            token
        });
    }

    /**
     * 通用请求方法
     * @param options 请求选项
     * @returns API响应数据
     */
    private async request(options: APIRequestOptions): Promise<APIResponseData> {
        const startTime = Date.now();

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (options.token) {
            headers['Authorization'] = `Bearer ${options.token}`;
        }

        const requestOptions: any = {
            method: options.method,
            headers
        };

        if (options.data && (options.method === 'POST' || options.method === 'PUT')) {
            requestOptions.body = JSON.stringify(options.data);
        }

        const response = await fetch(options.url, requestOptions);
        const responseTime = Date.now() - startTime;

        let body: any;
        try {
            body = await response.json();
        } catch {
            body = await response.text();
        }

        return {
            status: response.status,
            statusText: response.statusText,
            headers: Object.fromEntries(response.headers.entries()),
            body,
            responseTime
        };
    }

    /**
     * 验证API响应
     * @param response API响应数据
     * @param expected 期望的响应数据
     * @returns 验证结果
     */
    async verifyResponse(response: APIResponseData, expected: any): Promise<boolean> {
        // 验证状态码
        if (expected.status && response.status !== expected.status) {
            return false;
        }

        // 验证响应体结构
        if (expected.body) {
            return this.deepEqual(response.body, expected.body);
        }

        return true;
    }

    /**
     * 获取API响应时间
     * @param endpoint API端点
     * @param token 认证token
     * @returns 响应时间（毫秒）
     */
    async getResponseTime(endpoint: string, token?: string): Promise<number> {
        const response = await this.get(endpoint, token);
        return response.responseTime;
    }

    /**
     * 拦截页面API请求
     * @param page 页面对象
     * @param urlPattern URL模式
     * @param callback 拦截回调
     */
    static async interceptRequests(
        page: Page,
        urlPattern: string | RegExp,
        callback: (request: any) => void
    ): Promise<void> {
        await page.route(urlPattern, callback);
    }

    /**
     * 验证API请求参数
     * @param page 页面对象
     * @param urlPattern URL模式
     * @returns 请求参数验证结果
     */
    static async validateRequestParams(
        page: Page,
        urlPattern: string | RegExp
    ): Promise<{ isValid: boolean; errors: string[] }> {
        const errors: string[] = [];
        let isValid = true;

        await page.route(urlPattern, (route, request) => {
            const url = request.url();
            const method = request.method();
            const headers = request.headers();

            // 验证必需的headers
            if (!headers['content-type'] && (method === 'POST' || method === 'PUT')) {
                errors.push('Missing Content-Type header');
                isValid = false;
            }

            // 验证Authorization header
            if (!headers['authorization'] && !url.includes('/login')) {
                errors.push('Missing Authorization header');
                isValid = false;
            }

            route.continue();
        });

        return { isValid, errors };
    }

    /**
     * 深度比较两个对象
     * @param obj1 对象1
     * @param obj2 对象2
     * @returns 是否相等
     */
    private deepEqual(obj1: any, obj2: any): boolean {
        if (obj1 === obj2) return true;

        if (obj1 == null || obj2 == null) return false;

        if (typeof obj1 !== typeof obj2) return false;

        if (typeof obj1 !== 'object') return obj1 === obj2;

        const keys1 = Object.keys(obj1);
        const keys2 = Object.keys(obj2);

        if (keys1.length !== keys2.length) return false;

        for (const key of keys1) {
            if (!keys2.includes(key)) return false;
            if (!this.deepEqual(obj1[key], obj2[key])) return false;
        }

        return true;
    }
}