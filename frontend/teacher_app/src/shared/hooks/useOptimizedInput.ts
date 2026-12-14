/**
 * 表单输入防抖与节流 Hook，减少高频检索场景的重复请求
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { debounce, throttle } from '../utils/webVitalsOptimizations';

interface UseOptimizedInputOptions {
  debounceMs?: number;
  throttleMs?: number;
  mode?: 'debounce' | 'throttle' | 'immediate';
  onValidate?: (value: string) => Promise<boolean> | boolean;
}

/**
 * 优化输入处理的Hook
 * 
 * 特性：
 * - 立即更新UI（优化FID）
 * - 延迟处理复杂逻辑
 * - 支持防抖和节流
 */
export function useOptimizedInput(
  initialValue: string = '',
  options: UseOptimizedInputOptions = {}
) {
  const {
    debounceMs = 300,
    throttleMs = 100,
    mode = 'debounce',
    onValidate,
  } = options;

  const [value, setValue] = useState(initialValue);
  const [debouncedValue, setDebouncedValue] = useState(initialValue);
  const [isValidating, setIsValidating] = useState(false);
  const [isValid, setIsValid] = useState(true);

  // 创建防抖/节流函数
  const debouncedSetValue = useRef(
    debounce((val: string) => {
      setDebouncedValue(val);
    }, debounceMs)
  ).current;

  const throttledSetValue = useRef(
    throttle((val: string) => {
      setDebouncedValue(val);
    }, throttleMs)
  ).current;

  // 处理输入变化
  const handleChange = useCallback((newValue: string) => {
    // 立即更新UI - 优化FID
    setValue(newValue);

    // 根据模式延迟处理
    if (mode === 'debounce') {
      debouncedSetValue(newValue);
    } else if (mode === 'throttle') {
      throttledSetValue(newValue);
    } else {
      setDebouncedValue(newValue);
    }
  }, [mode, debouncedSetValue, throttledSetValue]);

  // 验证逻辑
  useEffect(() => {
    if (!onValidate) return;

    const validate = async () => {
      setIsValidating(true);
      try {
        const result = await onValidate(debouncedValue);
        setIsValid(result);
      } catch (error) {
        setIsValid(false);
      } finally {
        setIsValidating(false);
      }
    };

    validate();
  }, [debouncedValue, onValidate]);

  return {
    value,
    debouncedValue,
    isValidating,
    isValid,
    handleChange,
    setValue,
  };
}

export default useOptimizedInput;
