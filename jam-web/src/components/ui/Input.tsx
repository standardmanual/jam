import React from 'react';
import type { ChangeEventHandler, CSSProperties, InputHTMLAttributes, ReactNode, Ref } from 'react';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  placeholder?: string;
  value?: string;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  type?: string;
  id?: string;
  name?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  /** Visual validation state. 오류 --danger, 성공 --success (1px 테두리 + 같은 색 inset 링 1px로 시각 2px). */
  state?: 'default' | 'error' | 'success';
  /**
   * 입력칸 면. `outline`(기본)은 흰 면 + 1px --field-border, `filled`는 테두리 대신 회색 면(--background-secondary)이다.
   * filled는 1px 테두리를 투명으로 남겨 높이가 outline과 같다. 오류·성공 상태의 테두리는 filled에서도 그대로 보인다.
   * 포커스일 때는 --foreground 1px 안쪽 선이 보인다. 사용자 검색칸에서 쓴다(티켓 20261128_1837).
   */
  fill?: 'outline' | 'filled';
  disabled?: boolean;
  /** 입력칸 앞 슬롯(검색 아이콘, `@` 접두어 등) */
  leading?: ReactNode;
  /** 입력칸 뒤 슬롯(스피너, 제출 버튼 등) */
  trailing?: ReactNode;
  /** 슬롯 래퍼 DOM ref (오류 흔들림 애니메이션 등) */
  containerRef?: Ref<HTMLDivElement>;
  /** 슬롯 래퍼 className */
  containerClassName?: string;
  /** 슬롯 래퍼 인라인 style */
  containerStyle?: CSSProperties;
}

/**
 * Input — text field (캡슐형).
 * v2 changes:
 *   - id, name, aria-label, aria-describedby props added (WCAG 1.3.1, 4.1.2)
 *   - state: 'default' | 'error' | 'success' — visual validation feedback
 *   - ...rest spread allows any HTML input attribute to pass through
 *   - focus-visible handled globally by styles.css
 *
 * v3 changes (티켓 20261015_2133, 2회):
 *   - 면 --surface(흰) + 1px --field-border + --field-radius(캡슐). 서비스 UserSearchBar와 같은 레시피다.
 *     옛 --background-secondary 면은 크림 위 1.07:1이라 입력창이 보이지 않았다.
 *   - 오류 --danger, 성공 --success (옛 희귀도 색 제거). 상태 테두리는 border를 1px로
 *     두고 같은 색 inset 링 1px를 더해 시각 2px로 만든다 — border 두께가 1px → 2px로 변하면 안쪽 글자가
 *     1px 움직인다.
 *   - `surface="inverse"` 삭제.
 *
 * v4 changes (티켓 20261125_1444):
 *   - `leading` / `trailing` 슬롯(아이콘, `@` 접두어, 스피너, 우측 버튼)과 `containerRef` / `containerClassName` / `containerStyle` 추가.
 *     슬롯을 넘기지 않으면 기존과 동일한 단일 `<input>`을 그대로 렌더한다.
 *
 * v5 changes (티켓 20261128_1837):
 *   - `fill="filled"` 추가: 테두리 대신 회색 면(--background-secondary) 입력칸. 기본(`outline`)은 이전과 같다.
 *
 * @summary 캡슐 모양의 글자 입력칸이다. 프로필 편집·사용자 검색·온보딩·탈퇴 시트에서 쓴다.
 */
export function Input({
  placeholder = '',
  value,
  onChange,
  type = 'text',
  id,
  name,
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedby,
  state = 'default',
  fill = 'outline',
  disabled = false,
  leading,
  trailing,
  containerRef,
  containerClassName = '',
  containerStyle,
  style,
  className,
  ...rest
}: InputProps) {
  const borderColorByState = {
    default: 'var(--field-border)',
    error: 'var(--danger)',
    success: 'var(--success)',
  };
  const ringByState = {
    default: 'none',
    error: 'inset 0 0 0 1px var(--danger)',
    success: 'inset 0 0 0 1px var(--success)',
  };

  const filled = fill === 'filled';
  // filled의 기본 상태는 테두리를 투명으로 남긴다(두께는 1px 그대로라 높이·글자 위치가 outline과 같다)
  const border = filled && state === 'default'
    ? '1px solid transparent'
    : `1px solid ${borderColorByState[state] ?? borderColorByState.default}`;
  const faceBackground = filled ? 'var(--background-secondary)' : 'var(--surface)';
  // filled 포커스 표시: 인라인 box-shadow를 이기려고 important를 쓴다
  const filledFocusClass = 'focus-within:[box-shadow:inset_0_0_0_1px_var(--foreground)]!';
  const boxShadow = ringByState[state] ?? ringByState.default;

  if (leading || trailing || containerRef || containerClassName || containerStyle) {
    return (
      <div
        ref={containerRef}
        className={[filled ? filledFocusClass : '', containerClassName].filter(Boolean).join(' ') || undefined}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          width: '100%',
          minHeight: 44,
          borderRadius: 'var(--field-radius)',
          border,
          boxShadow,
          padding: trailing ? '4px 4px 4px 16px' : '0 16px',
          background: faceBackground,
          boxSizing: 'border-box',
          opacity: disabled ? 0.4 : 1,
          ...containerStyle,
        }}
      >
        {leading}
        <input
          id={id}
          name={name}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-describedby={ariaDescribedby}
          aria-invalid={state === 'error' ? true : undefined}
          className={className}
          style={{
            flex: 1,
            minWidth: 0,
            outline: 'none',
            padding: 0,
            fontSize: 'var(--text-base)',
            lineHeight: 'var(--text-base--line-height)',
            fontFamily: 'var(--font-family-base)',
            color: 'var(--foreground)',
            cursor: disabled ? 'not-allowed' : 'text',
            ...style,
          }}
          {...rest}
        />
        {trailing}
      </div>
    );
  }

  return (
    <input
      id={id}
      name={name}
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedby}
      aria-invalid={state === 'error' ? true : undefined}
      className={[filled ? 'focus:[box-shadow:inset_0_0_0_1px_var(--foreground)]!' : '', className].filter(Boolean).join(' ') || undefined}
      style={{
        width: '100%',
        height: 44,
        borderRadius: 'var(--field-radius)',
        border,
        boxShadow,
        padding: '0 20px',
        fontSize: 'var(--text-base)',
        lineHeight: 'var(--text-base--line-height)',
        fontFamily: 'var(--font-family-base)',
        color: 'var(--foreground)',
        background: faceBackground,
        boxSizing: 'border-box',
        opacity: disabled ? 0.4 : 1,
        cursor: disabled ? 'not-allowed' : 'text',
        ...style,
      }}
      {...rest}
    />
  );
}
