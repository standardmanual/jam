import React from 'react';
import type { ReactNode, CSSProperties, MouseEventHandler, HTMLAttributes } from 'react';

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onClick'> {
  /**
   * 면 톤.
   * - `default`: `--card-bg`(흰) 면, 테두리 없음. 그림자 없음.
   * - `tint`: `--background-secondary`, 테두리 없음. 흰 카드 안 구획용.
   * - `inverse`: `--background-inverse`(어두운 반전 면) + `--snow` 글자, 테두리 없음. 안에서 글자 토큰(`--foreground`·`--muted`·`--link`)을 반전 값으로 스스로 정하므로 티켓 잉크 구간 안에서도 읽힌다.
   */
  tone?: 'default' | 'tint' | 'inverse';
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  onClick?: MouseEventHandler<HTMLDivElement>;
}

/**
 * Card — surface container.
 * tone: 'default' | 'tint' | 'inverse'
 *
 * 면 레시피(JAM 2.0 라이트, 티켓 20261015_2133):
 *   - default: --card-bg(#ffffff) 면, 테두리 없음. #262626 바탕(--background, 블랙 계열 기본 바탕·티켓 20261129_1238) 위에서 면 대비로만 구분한다. 그림자는 쓰지 않는다(티켓 20261108_1940).
 *   - tint:    --background-secondary(테두리 없음). 카드 안 구획용이다. 흰 카드 안에 흰 카드를 겹치지 않고 안쪽 구획은 이 tint를 쓴다.
 *   - inverse: --background-inverse(어두운 반전 면) + --snow 글자(+ 글자 토큰 --foreground·--muted·--link을 반전 값으로 지정), 테두리 없음. 서비스 화면에서는
 *              선택 표시 같은 신호 용도뿐이다. default와 같이 테두리가 없어 박스 크기가 같다(티켓 20261108_1940).
 *
 * 그 밖의 약속:
 *   - padding prop 없음 — --card-padding 토큰(16)을 인라인 style로 넣는다. 호출부 className의 여백 클래스(p-*)는 인라인 style에 밀려 무시되므로 쓰지 않는다(check-ui-rules의 card-padding 규칙이 거절한다). 여백을 바꿔야 하면 style로 덮는다
 *   - radius prop 없음 — 항상 --radius-2xl
 *   - ...rest spread로 className, data-*, aria-*를 통과시킨다
 *   - 테두리를 그리지 않는다
 *
 * @summary 흰 면의 둥근 카드 틀이다. 서비스 화면 대부분의 묶음 면이며 tint는 카드 안 구획, inverse는 선택·안내 신호에 쓴다.
 */
export function Card({ tone = 'default', children, className = '', style = {}, onClick, ...rest }: CardProps) {
  const interactive = Boolean(onClick);

  const backgrounds = {
    default: {
      background: 'var(--card-bg)',
      color: 'var(--foreground)',
    },
    tint: {
      background: 'var(--background-secondary)',
      color: 'var(--foreground)',
    },
    inverse: {
      background: 'var(--background-inverse)',
      color: 'var(--snow)',
      // 티켓 카드 구간(.cards·.ink)이 되돌린 글자 토큰을 이 면 안에서 다시 반전 글자로 읽히게 한다(티켓 20261127_1555). 호출부 style이 뒤에서 덮는다
      ...({ '--foreground': 'var(--snow)', '--muted': 'var(--muted-on-inverse)', '--link': 'var(--snow)' } as CSSProperties),
    },
  };

  return (
    <div
      className={className}
      onClick={onClick}
      role={rest.role ?? (interactive ? 'button' : undefined)}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={interactive ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.(e as unknown as React.MouseEvent<HTMLDivElement>); // 키보드 이벤트를 클릭 핸들러에 그대로 넘기는 기존 동작 유지(타입만 맞춘다)
        }
      } : undefined}
      style={{
        borderRadius: 'var(--radius-2xl)',
        padding: 'var(--card-padding)',
        boxSizing: 'border-box',
        cursor: interactive ? 'pointer' : undefined,
        ...backgrounds[tone] ?? backgrounds.default,
        ...style,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
