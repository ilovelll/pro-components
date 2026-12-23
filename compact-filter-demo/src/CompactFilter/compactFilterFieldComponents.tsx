import React from 'react';
import ProFormCascader from '@ant-design/pro-components/es/form/components/Cascader/index.js';
import ProFormCheckbox from '@ant-design/pro-components/es/form/components/Checkbox/index.js';
import ProFormDatePicker from '@ant-design/pro-components/es/form/components/DatePicker/index.js';
import ProFormDateTimePicker from '@ant-design/pro-components/es/form/components/DatePicker/DateTimePicker.js';
import ProFormTimePicker from '@ant-design/pro-components/es/form/components/DatePicker/TimePicker.js';
import ProFormDateRangePicker from '@ant-design/pro-components/es/form/components/DateRangePicker/index.js';
import { ProFormDateMonthRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/DateMonthRangePicker.js';
import { ProFormDateQuarterRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/DateQuarterRangePicker.js';
import { ProFormDateTimeRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/DateTimeRangePicker.js';
import { ProFormDateWeekRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/DateWeekRangePicker.js';
import { ProFormDateYearRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/DateYearRangePicker.js';
import { ProFormTimeRangePicker } from '@ant-design/pro-components/es/form/components/DateRangePicker/TimeRangePicker.js';
import ProFormDigit from '@ant-design/pro-components/es/form/components/Digit/index.js';
import ProFormDigitRange from '@ant-design/pro-components/es/form/components/Digit/DigitRange.js';
import ProFormFieldSet from '@ant-design/pro-components/es/form/components/FieldSet/index.js';
import ProFormSelect from '@ant-design/pro-components/es/form/components/Select/index.js';
import ProFormSlider from '@ant-design/pro-components/es/form/components/Slider/index.js';
import ProFormSwitch from '@ant-design/pro-components/es/form/components/Switch/index.js';
import ProFormText from '@ant-design/pro-components/es/form/components/Text/index.js';
import ProFormTextArea from '@ant-design/pro-components/es/form/components/TextArea/index.js';
import ProFormTreeSelect from '@ant-design/pro-components/es/form/components/TreeSelect/index.js';

/**
 * 字段在 CompactFilter 中的编辑形态（对齐 DevUI CategorySearch）：
 * text 原地编辑、select 单选/多选列表、multiple 复选列表、
 * range 范围面板、generic 通用控件面板。
 */
export type CompactFilterFieldKind =
  'text' | 'select' | 'multiple' | 'range' | 'generic';

/**
 * 与 LightFilter 字段助手同构的包装：透传 props，并以 light 模式渲染字段。
 * 同时在包装组件上标记编辑形态，CompactFilter 据此决定标签的编辑面板。
 */
const createCompactFilterField = (
  Field: React.ComponentType<Record<string, unknown>>,
  kind: CompactFilterFieldKind,
) => {
  const FieldWrapper = (props: Record<string, unknown>) => {
    const { proFieldProps, ...rest } = props;
    return (
      <Field
        {...rest}
        proFieldProps={{ light: true, ...(proFieldProps as object) }}
      />
    );
  };
  FieldWrapper.displayName = 'CompactFilterField';
  (
    FieldWrapper as { compactFilterKind?: CompactFilterFieldKind }
  ).compactFilterKind = kind;
  return FieldWrapper;
};

/** 挂在 `CompactFilter` 上的字段助手（`CompactFilter.select` 等），清单与 LightFilter 对齐 */
export const compactFilterFieldComponents = {
  input: createCompactFilterField(ProFormText, 'text'),
  password: createCompactFilterField(ProFormText.Password, 'text'),
  text: createCompactFilterField(ProFormText, 'text'),
  textArea: createCompactFilterField(ProFormTextArea, 'text'),
  select: createCompactFilterField(ProFormSelect, 'select'),
  searchSelect: createCompactFilterField(ProFormSelect.SearchSelect, 'select'),
  treeSelect: createCompactFilterField(ProFormTreeSelect, 'generic'),
  cascader: createCompactFilterField(ProFormCascader, 'generic'),
  digit: createCompactFilterField(ProFormDigit, 'generic'),
  digitRange: createCompactFilterField(ProFormDigitRange, 'range'),
  slider: createCompactFilterField(ProFormSlider, 'generic'),
  date: createCompactFilterField(ProFormDatePicker, 'generic'),
  dateTime: createCompactFilterField(ProFormDateTimePicker, 'generic'),
  time: createCompactFilterField(ProFormTimePicker, 'generic'),
  timeRange: createCompactFilterField(ProFormTimeRangePicker, 'range'),
  dateRange: createCompactFilterField(ProFormDateRangePicker, 'range'),
  dateTimeRange: createCompactFilterField(ProFormDateTimeRangePicker, 'range'),
  weekRange: createCompactFilterField(ProFormDateWeekRangePicker, 'range'),
  monthRange: createCompactFilterField(ProFormDateMonthRangePicker, 'range'),
  quarterRange: createCompactFilterField(
    ProFormDateQuarterRangePicker,
    'range',
  ),
  yearRange: createCompactFilterField(ProFormDateYearRangePicker, 'range'),
  timePickerRange: createCompactFilterField(
    ProFormTimePicker.RangePicker,
    'range',
  ),
  checkboxGroup: createCompactFilterField(ProFormCheckbox.Group, 'multiple'),
  fieldSet: createCompactFilterField(ProFormFieldSet, 'generic'),
  switch: createCompactFilterField(ProFormSwitch, 'generic'),
} as const;
