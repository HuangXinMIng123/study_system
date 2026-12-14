import React from 'react';
import {
  AppstoreOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  BankOutlined,
  BarChartOutlined,
  BellOutlined,
  BookOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  CheckOutlined,
  CheckSquareOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  CodeOutlined,
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  EnvironmentOutlined,
  ExclamationCircleOutlined,
  ExperimentOutlined,
  FileAddOutlined,
  FileDoneOutlined,
  FileExclamationOutlined,
  FileTextOutlined,
  FolderOpenOutlined,
  FunctionOutlined,
  GlobalOutlined,
  IdcardOutlined,
  InboxOutlined,
  LeftOutlined,
  LogoutOutlined,
  MenuOutlined,
  MessageOutlined,
  PictureOutlined,
  PlusCircleOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
  ReadOutlined,
  RightOutlined,
  RobotOutlined,
  SearchOutlined,
  SoundOutlined,
  SyncOutlined,
  TeamOutlined,
  ToolOutlined,
  UserAddOutlined,
  UserDeleteOutlined,
  UserOutlined,
} from '@ant-design/icons';

interface MaterialIconProps {
  name: string;
  className?: string;
  style?: React.CSSProperties;
}

const ICON_MAP: Record<string, React.ComponentType<any>> = {
  dashboard: AppstoreOutlined,
  library_books: BookOutlined,
  book: ReadOutlined,
  auto_stories: ReadOutlined,
  menu_book: ReadOutlined,
  history_edu: ReadOutlined,
  group: TeamOutlined,
  group_add: UserAddOutlined,
  person: UserOutlined,
  person_add: UserAddOutlined,
  person_off: UserDeleteOutlined,
  assignment: FileTextOutlined,
  assignment_add: FileAddOutlined,
  assignment_late: FileExclamationOutlined,
  assignment_turned_in: FileDoneOutlined,
  edit_note: FileTextOutlined,
  chat_bubble: MessageOutlined,
  notifications: BellOutlined,
  notifications_off: BellOutlined,
  campaign: SoundOutlined,
  search: SearchOutlined,
  menu: MenuOutlined,
  logout: LogoutOutlined,
  close: CloseOutlined,
  add: PlusOutlined,
  add_circle: PlusCircleOutlined,
  edit: EditOutlined,
  delete: DeleteOutlined,
  done_all: CheckOutlined,
  arrow_back: ArrowLeftOutlined,
  arrow_back_ios_new: LeftOutlined,
  arrow_forward: ArrowRightOutlined,
  arrow_forward_ios: RightOutlined,
  expand_more: DownOutlined,
  calendar_today: CalendarOutlined,
  calendar_month: CalendarOutlined,
  schedule: ClockCircleOutlined,
  location_on: EnvironmentOutlined,
  school: BankOutlined,
  checklist: CheckSquareOutlined,
  task_alt: CheckCircleOutlined,
  bar_chart: BarChartOutlined,
  badge: IdcardOutlined,
  error: ExclamationCircleOutlined,
  event_busy: CalendarOutlined,
  inbox: InboxOutlined,
  inventory_2: FolderOpenOutlined,
  sync: SyncOutlined,
  broken_image: PictureOutlined,
  help_outline: QuestionCircleOutlined,
  quiz: QuestionCircleOutlined,
  smart_toy: RobotOutlined,
  code: CodeOutlined,
  functions: FunctionOutlined,
  science: ExperimentOutlined,
  build: ToolOutlined,
  language: GlobalOutlined,
};

/**
 * 本地 SVG 图标映射组件：替代外链 Material Symbols 字体图标，保证断网环境稳定渲染
 */
export const MaterialIcon: React.FC<MaterialIconProps> = ({ name, className = '', style }) => {
  const IconComp = ICON_MAP[name] || AppstoreOutlined;
  return (
    <span className={`local-icon ${className}`.trim()} style={style} aria-hidden="true">
      <IconComp />
    </span>
  );
};

export default MaterialIcon;
