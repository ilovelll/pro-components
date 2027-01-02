import {
  CompactFilter,
  ProConfigProvider,
  ProFormField,
} from '@ant-design/pro-components';
import { Alert } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { textRangeValueTypeMap } from './compact-filter-text-range';

// 原型（方案 A+C 单层弹层版）：点标签直接打开原生 RangePicker 弹层
// （双月历、区间高亮、选完开始自动跳结束、presets 原生、OK 确定），
// 模式切换 [范围 | ≥ 仅开始 | ≤ 仅结束] 注入日历面板顶部
// + allowEmpty 单边选填；
// digitRange / textRange 双 input 连体样式。值格式不变：[start, end]，
// 单边为 [start, undefined] / [undefined, end]，标签 ≥ / ≤。
export default () => {
  const [result, setResult] = useState('');

  return (
    <ProConfigProvider valueTypeMap={textRangeValueTypeMap}>
      <div style={{ padding: 24, display: 'grid', gap: 16, maxWidth: 980 }}>
        <Alert
          type="info"
          showIcon
          message="Range 两全原型（单层弹层）：原生 RangePicker + 模式切换（范围 / ≥ 仅开始 / ≤ 仅结束），digitRange 连体双 input"
          description="试试：点「创建时间」标签直接打开日历选区间，点 OK 确定；切到「≥ 仅开始」只选开始；点外部取消；「金额」只填最小值；最后点搜索看提交值。"
        />
        <CompactFilter
          initialValues={{
            createdAt: [dayjs('2026-12-01'), undefined],
            amount: [100, undefined],
          }}
          onFinish={async (values) => {
            setResult(JSON.stringify(values, null, 2));
          }}
          onReset={() => setResult('')}
        >
          <CompactFilter.dateRange
            name="createdAt"
            label="创建时间"
            fieldProps={{
              presets: [
                {
                  label: '最近7天',
                  value: [dayjs().add(-7, 'd'), dayjs()],
                },
                {
                  label: '最近30天',
                  value: [dayjs().add(-30, 'd'), dayjs()],
                },
              ],
            }}
          />
          <CompactFilter.dateTimeRange name="updatedAt" label="更新时间" />
          <CompactFilter.timeRange name="period" label="营业时段" />
          <CompactFilter.digitRange name="amount" label="金额" />
          {/* 自定义 valueType textRange（valueTypeMap 注册，连体双 input） */}
          <ProFormField
            name="orderNo"
            label="订单号"
            valueType={'textRange' as never}
          />
        </CompactFilter>
        {result && <pre aria-label="查询结果">{result}</pre>}
      </div>
    </ProConfigProvider>
  );
};
