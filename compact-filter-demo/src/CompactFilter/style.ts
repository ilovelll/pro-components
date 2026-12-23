import type { GenerateStyle, ProAliasToken } from '@ant-design/pro-components/es/provider/index.js';
import { useStyle as useAntdStyle } from '@ant-design/pro-components/es/provider/index.js';

export interface CompactFilterToken extends ProAliasToken {
  componentCls: string;
}

/**
 * 框体使用 antd Input.Search（affix wrapper + 右侧 enterButton 搜索按钮 +
 * allowClear 清除），边框/高度/圆角/聚焦态/size/variant/status 全部由
 * antd Input 已有样式与 token 提供；这里只补标签 chips 与 prefix 适配样式。
 * 标签删除图标保持小 × 形态。
 */
const genCompactFilterStyle: GenerateStyle<CompactFilterToken> = (token) => {
  return {
    [token.componentCls]: {
      boxSizing: 'border-box',
      display: 'flex',
      alignItems: 'center',
      gap: token.marginXS,
      width: '100%',
      '&-box-wrap': {
        position: 'relative',
        flex: 1,
        minWidth: 0,
      },
      // antd Input.Search 适配：chips 在 prefix 中可收缩滚动，
      // 尾部 input 保留最小宽度；collapse 时 affix wrapper 换行、搜索按钮拉满高度。
      '&-search': {
        width: '100%',
        [`${token.antCls}-input-affix-wrapper`]: {
          alignItems: 'center',
        },
        [`${token.antCls}-input-prefix`]: {
          flex: '0 1 auto',
          minWidth: 0,
          marginInlineEnd: token.paddingXXS,
        },
        [`> ${token.antCls}-input-affix-wrapper > input${token.antCls}-input`]:
          {
            flex: '1 0 150px',
            minWidth: 150,
          },
        [`${token.antCls}-input-search-btn`]: {
          height: 'auto',
          alignSelf: 'stretch',
        },
        // suffix 内清除图标（antd allowClear 原生 span）与「查看全部」按钮
        // 统一容器高度与垂直居中，避免基线错位。
        [`${token.antCls}-input-suffix`]: {
          alignItems: 'center',
        },
        [`${token.antCls}-input-clear-icon`]: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: 24,
          lineHeight: 1,
          verticalAlign: 'middle',
          [token.iconCls]: {
            display: 'inline-flex',
            alignItems: 'center',
            lineHeight: 1,
            verticalAlign: 'middle',
            svg: {
              display: 'block',
            },
          },
        },
      },
      '&-search-collapse': {
        [`${token.antCls}-input-affix-wrapper`]: {
          flexWrap: 'wrap',
          rowGap: token.marginXXS,
        },
        [`${token.antCls}-input-prefix`]: {
          flex: '1 1 auto',
        },
      },
      // 尾部为空时补的清除按钮与 antd allowClear 图标同形态（ant-input-clear-icon），
      // 容器高度/行高与「查看全部」图标按钮一致，垂直居中对齐。
      '&-clear': {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: 24,
        lineHeight: 1,
        verticalAlign: 'middle',
        [token.iconCls]: {
          display: 'inline-flex',
          alignItems: 'center',
          lineHeight: 1,
          verticalAlign: 'middle',
          svg: {
            display: 'block',
          },
        },
        '&:disabled': {
          cursor: 'not-allowed',
        },
      },
      '&-anchor': {
        position: 'absolute',
        bottom: 0,
        width: 1,
        height: 1,
        pointerEvents: 'none',
      },
      '&-icon-btn': {
        flexShrink: 0,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 26,
        height: 24,
        padding: 0,
        lineHeight: 1,
        verticalAlign: 'middle',
        [token.iconCls]: {
          display: 'inline-flex',
          alignItems: 'center',
          lineHeight: 1,
          verticalAlign: 'middle',
          svg: {
            display: 'block',
          },
        },
        border: 'none',
        borderRadius: token.borderRadiusSM,
        background: 'transparent',
        color: token.colorTextQuaternary,
        fontSize: token.fontSize,
        cursor: 'pointer',
        transition: `color ${token.motionDurationMid}`,
        '&:hover': {
          color: token.colorIcon,
        },
        '&:disabled': {
          cursor: 'not-allowed',
        },
      },
      '&-tags': {
        flex: 1,
        minWidth: 0,
        display: 'flex',
        alignItems: 'center',
        gap: token.marginXXS,
      },
      '&-tags-scroll': {
        flexWrap: 'nowrap',
        overflowX: 'auto',
        // 默认隐藏滚动条（DevUI 形态）；标签溢出时鼠标 hover 到框体，
        // 下方出现细横向滚动条，用户可拖拉查看被裁掉的条件。
        // 未溢出时 overflow 不触发，滚动条不会出现。
        scrollbarWidth: 'none',
        '&::-webkit-scrollbar': {
          display: 'none',
          height: 6,
        },
        '&::-webkit-scrollbar-track': {
          background: 'transparent',
        },
        '&::-webkit-scrollbar-thumb': {
          borderRadius: 3,
          backgroundColor: token.colorFill,
          '&:hover': {
            backgroundColor: token.colorFillSecondary,
          },
        },
      },
      '&-box-wrap:hover': {
        [`${token.componentCls}-tags-scroll`]: {
          scrollbarWidth: 'thin',
          scrollbarColor: `${token.colorFill} transparent`,
          '&::-webkit-scrollbar': {
            display: 'block',
          },
        },
      },
      '&-tags-collapse': {
        flexWrap: 'wrap',
        rowGap: token.marginXXS,
      },
      '&-tag': {
        flexShrink: 0,
        display: 'inline-flex',
        alignItems: 'center',
        gap: token.marginXXS,
        height: 22,
        paddingInlineStart: token.paddingXS,
        paddingInlineEnd: 2,
        border: `${token.lineWidth}px ${token.lineType} ${token.colorPrimaryBorder}`,
        borderRadius: token.borderRadiusSM,
        backgroundColor: token.colorPrimaryBg,
        color: token.colorText,
        fontSize: token.fontSizeSM,
        lineHeight: '20px',
        whiteSpace: 'nowrap',
        cursor: 'pointer',
        '&:hover': {
          borderColor: token.colorPrimaryBorderHover,
        },
      },
      '&-tag-text': {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      },
      '&-tag-close': {
        flexShrink: 0,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 16,
        height: 16,
        padding: 0,
        border: 'none',
        borderRadius: token.borderRadiusSM,
        background: 'transparent',
        color: token.colorTextTertiary,
        fontSize: 10,
        cursor: 'pointer',
        '&:hover': {
          color: token.colorText,
          backgroundColor: token.colorFillSecondary,
        },
      },
      '&-tag-editing': {
        cursor: 'text',
        paddingInlineEnd: token.paddingXS,
      },
      '&-tag-input': {
        width: 110,
        height: 20,
        padding: 0,
        border: 'none',
        outline: 'none',
        background: 'transparent',
        color: token.colorText,
        fontSize: token.fontSizeSM,
      },
      '&-submitter': {
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        gap: token.marginXS,
        [`${token.antCls}-form-item`]: {
          marginBlock: 0,
        },
      },
      '&-menu': {
        minWidth: 180,
        maxWidth: 360,
        maxHeight: 320,
        overflowY: 'auto',
        marginInline: `-${token.paddingSM}px`,
        marginBlock: `-${token.paddingXS}px`,
        paddingBlock: token.paddingXXS,
      },
      '&-menu-item': {
        display: 'block',
        width: '100%',
        paddingBlock: 5,
        paddingInline: token.paddingSM,
        border: 'none',
        background: 'transparent',
        color: token.colorText,
        fontSize: token.fontSize,
        lineHeight: token.lineHeight,
        textAlign: 'start',
        whiteSpace: 'nowrap',
        cursor: 'pointer',
        '&:hover': {
          backgroundColor: token.colorFillTertiary,
        },
      },
      '&-menu-empty': {
        paddingBlock: 5,
        paddingInline: token.paddingSM,
        color: token.colorTextTertiary,
        fontSize: token.fontSize,
        lineHeight: token.lineHeight,
        whiteSpace: 'nowrap',
      },
      '&-menu-item-selected': {
        color: token.colorPrimary,
        backgroundColor: token.colorPrimaryBg,
        '&:hover': {
          backgroundColor: token.colorPrimaryBgHover,
        },
      },
      '&-panel': {
        minWidth: 240,
        maxWidth: 420,
      },
      '&-check-list': {
        display: 'flex',
        flexDirection: 'column',
        gap: token.marginXS,
        maxHeight: 280,
        overflowY: 'auto',
        paddingBlock: token.paddingXXS,
      },
      '&-panel-footer': {
        display: 'flex',
        justifyContent: 'flex-end',
        gap: token.marginXS,
        marginTop: token.marginSM,
        paddingTop: token.paddingXS,
        borderTop: `${token.lineWidth}px ${token.lineType} ${token.colorSplit}`,
      },
      '&-editor': {
        minWidth: 240,
        [`${token.antCls}-form-item`]: {
          marginBlock: 0,
        },
      },
      '&-all': {
        display: 'flex',
        flexWrap: 'wrap',
        gap: token.marginXXS,
        maxWidth: 420,
        maxHeight: 320,
        overflowY: 'auto',
      },
    },
    [`${token.componentCls}-small`]: {
      [`${token.componentCls}-tag`]: {
        height: 18,
        lineHeight: '16px',
      },
    },
    [`${token.componentCls}-large`]: {
      [`${token.componentCls}-tag`]: {
        height: 26,
        lineHeight: '24px',
        fontSize: token.fontSize,
      },
    },
  };
};

export function useStyle(prefixCls: string) {
  return useAntdStyle('CompactFilter', (token) => {
    const layoutToken: CompactFilterToken = {
      ...token,
      componentCls: `.${prefixCls}`,
    };

    return [genCompactFilterStyle(layoutToken)];
  });
}
