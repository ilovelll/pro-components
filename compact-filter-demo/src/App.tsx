import type { ProColumns } from '@ant-design/pro-components';
import { ProTable } from '@ant-design/pro-components';
import { useState } from 'react';
import { CompactFilter } from './CompactFilter';

// CompactFilter 预览（ant-design/pro-components 讨论 #5666 的实现，未发版）
// 基于 antd Input.Search 的单行输入框：已选条件以标签展示在框内，
// 点框尾「点击此处添加筛选条件」添加条件（也可直接打字回车作关键词），
// 单选点选回填、多选/范围面板确定取消、文本标签原地编辑；
// 手动提交：点右侧搜索按钮（antd Input.Search 自带 enterButton）才查询，
// 清除按钮清除所有条件并立即以空条件 onReset。
//
// 注：已发布 pro-components 3.0.0 的 ProTable 还没有 search.filterType:'compact'，
// 下面第二个例子在预览环境用 CompactFilter + ProTable params 联动实现同样效果；
// PR 合并后可直接写 search={{ filterType: 'compact' }}，效果一致。

type Order = {
  id: number;
  name: string;
  status: 'pending' | 'shipped' | 'done' | 'cancelled';
  channel: 'online' | 'store' | 'partner';
  amount: number;
  createdAt: string;
};

const orders: Order[] = [
  { id: 1, name: '无线耳机', status: 'pending', channel: 'online', amount: 399, createdAt: '2026-12-01' },
  { id: 2, name: '机械键盘', status: 'shipped', channel: 'online', amount: 899, createdAt: '2026-12-02' },
  { id: 3, name: '人体工学椅', status: 'done', channel: 'store', amount: 2599, createdAt: '2026-12-03' },
  { id: 4, name: '显示器支架', status: 'pending', channel: 'partner', amount: 299, createdAt: '2026-12-04' },
  { id: 5, name: '降噪耳机', status: 'done', channel: 'online', amount: 1299, createdAt: '2026-12-05' },
  { id: 6, name: '办公桌', status: 'shipped', channel: 'store', amount: 1899, createdAt: '2026-12-06' },
  { id: 7, name: '无线鼠标', status: 'cancelled', channel: 'online', amount: 199, createdAt: '2026-12-07' },
  { id: 8, name: '笔记本电脑', status: 'pending', channel: 'partner', amount: 7999, createdAt: '2026-12-08' },
  { id: 9, name: '蓝牙音箱', status: 'done', channel: 'store', amount: 599, createdAt: '2026-12-09' },
  { id: 10, name: '平板电脑', status: 'shipped', channel: 'online', amount: 3499, createdAt: '2026-12-10' },
  { id: 11, name: '充电宝', status: 'pending', channel: 'online', amount: 149, createdAt: '2026-12-11' },
  { id: 12, name: '智能手表', status: 'done', channel: 'partner', amount: 2199, createdAt: '2026-12-12' },
];

type SearchParams = {
  name?: string;
  status?: Order['status'];
  channel?: Order['channel'][];
  amount?: [number, number];
  createdAt?: [string, string];
};

const columns: ProColumns<Order>[] = [
  { title: '商品名称', dataIndex: 'name' },
  {
    title: '状态',
    dataIndex: 'status',
    valueType: 'select',
    valueEnum: {
      pending: { text: '待发货', status: 'Warning' },
      shipped: { text: '已发货', status: 'Processing' },
      done: { text: '已完成', status: 'Success' },
      cancelled: { text: '已取消', status: 'Error' },
    },
  },
  {
    title: '渠道',
    dataIndex: 'channel',
    valueType: 'select',
    valueEnum: { online: '线上商城', store: '线下门店', partner: '合作伙伴' },
  },
  {
    title: '金额',
    dataIndex: 'amount',
    valueType: 'digitRange',
    render: (_, record) => `¥ ${record.amount.toLocaleString()}`,
  },
  { title: '下单时间', dataIndex: 'createdAt', valueType: 'dateRange' },
];

const filterFields = (
  <>
    <CompactFilter.input name="name" label="商品名称" />
    <CompactFilter.select
      name="status"
      label="状态"
      valueEnum={{
        pending: '待发货',
        shipped: '已发货',
        done: '已完成',
        cancelled: '已取消',
      }}
    />
    <CompactFilter.select
      name="channel"
      label="渠道"
      valueEnum={{ online: '线上商城', store: '线下门店', partner: '合作伙伴' }}
      fieldProps={{ mode: 'multiple' }}
    />
    <CompactFilter.digitRange name="amount" label="金额" />
    <CompactFilter.dateRange name="createdAt" label="下单时间" />
  </>
);

export default () => {
  const [result, setResult] = useState('');
  const [params, setParams] = useState<SearchParams>({ status: 'pending' });
  return (
    <div style={{ padding: 24, maxWidth: 900, margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h2>CompactFilter</h2>
      <p style={{ color: '#666' }}>
        所有筛选条件收进一个输入框。手动提交：改条件不自动查询，点右侧搜索按钮才生效；清除按钮清除所有条件（包括初始条件）并立即以空条件通知。
      </p>
      <CompactFilter
        initialValues={{ status: 'pending' }}
        defaultActiveFields={['status']}
        onFinish={async (values: Record<string, unknown>) => {
          setResult(JSON.stringify(values, null, 2));
        }}
        onReset={(values: Record<string, unknown>) => {
          setResult(JSON.stringify(values, null, 2));
        }}
      >
        {filterFields}
      </CompactFilter>
      {result && (
        <>
          <h4>查询 / 清除结果（onFinish / onReset values）</h4>
          <pre aria-label="查询结果">{result}</pre>
        </>
      )}

      <h2 style={{ marginTop: 48 }}>CompactFilter + ProTable</h2>
      <p style={{ color: '#666' }}>
        预览环境联动方式：CompactFilter 的 onFinish / onReset 驱动 ProTable 的 params 重新查询。
        PR 合并后可直接写 <code>search={'{{'} filterType: 'compact' {'}}'}</code>，效果一致。
        手动点搜索才查，清除所有条件立即以空参数重查。
      </p>
      <CompactFilter
        initialValues={{ status: 'pending' }}
        defaultActiveFields={['status']}
        onFinish={async (values: SearchParams) => setParams(values)}
        onReset={() => setParams({})}
      >
        {filterFields}
      </CompactFilter>
      <ProTable<Order, SearchParams>
        headerTitle="订单列表"
        rowKey="id"
        columns={columns}
        search={false}
        params={params}
        pagination={{ pageSize: 5 }}
        request={async (requestParams) => {
          const { name, status, channel, amount, createdAt } = requestParams;
          const data = orders.filter((order) => {
            if (name && !order.name.includes(name)) return false;
            if (status && order.status !== status) return false;
            if (channel?.length && !channel.includes(order.channel)) return false;
            if (amount && (order.amount < amount[0] || order.amount > amount[1])) return false;
            if (createdAt && (order.createdAt < createdAt[0] || order.createdAt > createdAt[1])) return false;
            return true;
          });
          return { data, total: data.length, success: true };
        }}
      />
    </div>
  );
};
