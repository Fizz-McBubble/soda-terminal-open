import type {
  RestoreRecoveryDamageReason,
  RestoreRecoverySafetyIssue,
} from '../../accounts/restoreRecovery'

export function damageReasonLabel(reason: RestoreRecoveryDamageReason, isEn: boolean) {
  return {
    record_invalid: isEn ? 'Unrecognized record structure' : '记录结构无法识别',
    key_mismatch: isEn
      ? 'Record identity does not match its storage key'
      : '记录身份与存储键不一致',
    scope_invalid: isEn ? 'Missing backup scope' : '副本范围缺失',
    created_at_invalid: isEn ? 'Invalid creation date' : '创建时间无效',
    backup_missing: isEn ? 'Original backup data is missing' : '原始备份内容缺失',
    backup_hash_mismatch: isEn
      ? 'Original backup data failed verification'
      : '原始备份内容校验失败',
    record_not_json_safe: isEn
      ? 'The backup file cannot preserve the complete record'
      : '备份文件无法完整保留这条记录',
  }[reason]
}

export function safetyIssueLabel(issue: RestoreRecoverySafetyIssue, isEn: boolean) {
  return {
    undefined_value: isEn ? 'an undefined value' : '未完整记录的内容',
    non_finite_number: isEn ? 'a non-finite number' : '无效数值',
    negative_zero: isEn ? 'negative zero' : '不受支持的数字格式',
    bigint: isEn ? 'an integer outside the supported range' : '超出备份支持范围的数字',
    unsupported_value: isEn ? 'an unsupported value type' : '不支持的值类型',
    cycle: isEn ? 'a circular reference' : '循环引用',
    sparse_array: isEn ? 'a sparse array' : '存在空缺的列表',
    map: isEn ? 'an unsupported map' : '不受支持的关联表格式',
    set: isEn ? 'an unsupported set' : '不受支持的集合格式',
    blob: isEn ? 'file data' : '无法直接保存的文件内容',
    array_buffer: isEn ? 'binary data' : '无法直接保存的二进制内容',
    typed_array: isEn ? 'an unsupported typed array' : '不受支持的数字列表格式',
    date: isEn ? 'an unconverted date' : '未转换的日期',
    regexp: isEn ? 'a regular expression' : '不受支持的匹配规则',
    non_plain_object: isEn ? 'a non-plain object' : '非普通对象',
  }[issue]
}
