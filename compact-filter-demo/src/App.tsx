import { useState } from 'react';
import { CompactFilter } from './CompactFilter';

// CompactFilter 预览（ant-design/pro-components 讨论 #5666 的实现，未发版）
// 基于 antd Input.Search 的单行输入框：已选条件以标签展示在框内，
// 点框尾「点击此处添加筛选条件」添加条件（也可直接打字回车作关键词），
// 单选点选回填、多选/范围面板确定取消、文本标签原地编辑；
// 手动提交：点右侧搜索按钮（antd Input.Search 自带 enterButton）才查询，清除按钮清除所有条件并立即以空条件 onReset。
// 注：ProTable 的 search.filterType:'compact' 集成不在已发布包内，此预览只含独立组件。
export default () => {
  const [result, setResult] = useState('');
  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h2>CompactFilter</h2>
      <p style={{ color: '#666' }}>
        所有筛选条件收进一个输入框。手动提交：改条件不自动查询，点右侧搜索按钮才生效；清除按钮清除所有条件（包括初始条件）并立即以空条件通知。
      </p>
      <CompactFilter
        initialValues={{ status: 'open' }}
        defaultActiveFields={['status']}
        onFinish={async (values: Record<string, unknown>) => {
          setResult(JSON.stringify(values, null, 2));
        }}
        onReset={(values: Record<string, unknown>) => {
          setResult(JSON.stringify(values, null, 2));
        }}
      >
        <CompactFilter.select
          name="status"
          label="状态"
          valueEnum={{ open: '待处理', closed: '已完成' }}
        />
        <CompactFilter.input name="keyword" label="关键词" />
        <CompactFilter.select
          name="channel"
          label="渠道"
          valueEnum={{ online: '线上商城', store: '线下门店', partner: '合作伙伴' }}
          fieldProps={{ mode: 'multiple' }}
        />
        <CompactFilter.dateRange name="createdAt" label="创建时间" />
        <CompactFilter.digitRange name="amount" label="金额" />
      </CompactFilter>
      {result && (
        <>
          <h4>查询 / 清除结果（onFinish / onReset values）</h4>
          <pre aria-label="查询结果">{result}</pre>
        </>
      )}
    </div>
  );
};
