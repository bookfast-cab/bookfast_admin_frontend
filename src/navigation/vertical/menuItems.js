// ** Icons
import HomeOutline from 'mdi-material-ui/HomeOutline'
import AlertOctagon from 'mdi-material-ui/AlertOctagon'
import AccountGroup from 'mdi-material-ui/AccountGroup'
import Car from 'mdi-material-ui/Car'
import CurrencyUsd from 'mdi-material-ui/CurrencyUsd'
import MapSearch from 'mdi-material-ui/MapSearch'
import Bell from 'mdi-material-ui/Bell'
import AccountCog from 'mdi-material-ui/AccountCog'
import ViewList from 'mdi-material-ui/ViewList'
import FormatListBulleted from 'mdi-material-ui/FormatListBulleted'
import FilePlus from 'mdi-material-ui/FilePlus'
import FolderOpen from 'mdi-material-ui/FolderOpen'
import FileDocument from 'mdi-material-ui/FileDocument'
import FileDocumentEdit from 'mdi-material-ui/FileDocumentEdit'
import MapMarkerRadius from 'mdi-material-ui/MapMarkerRadius'
import ClipboardList from 'mdi-material-ui/ClipboardList'
import ViewGridPlusOutline from 'mdi-material-ui/ViewGridPlusOutline'
import Table from 'mdi-material-ui/Table'
import MessageText from 'mdi-material-ui/MessageText'
import CreditCardOutline from 'mdi-material-ui/CreditCardOutline'
import SettingsOutline from 'mdi-material-ui/CogOutline'
import Web from 'mdi-material-ui/Web'
import ShieldAccount from 'mdi-material-ui/ShieldAccount'
import ListBox from 'mdi-material-ui/ListBox'
import GiftOutline from 'mdi-material-ui/GiftOutline'

import { List, PhoneAndroid } from '@mui/icons-material'
import { Bank, Cog, Wallet } from 'mdi-material-ui'

export const getAllMenuItems = (notificationCount = 0) => [
  { privilege: ['dashboard'], title: 'Dashboard', icon: HomeOutline, path: '/', roles: ['admin', 'staff'] },
  { privilege: ['dispatch'], title: 'Dispatch', icon: MapSearch, path: '/dispatchPanel', roles: ['admin', 'staff'] },
  { privilege: ['sos', 'dashboard'], title: 'SOS Alerts', icon: AlertOctagon, path: '/sos', roles: ['admin', 'staff'] },
  { privilege: ['global-search'], title: 'Global Search', icon: MapSearch, path: '/global-search', roles: ['admin', 'staff'] },
  { privilege: ['call-tracking'], title: 'Call Tracking', icon: PhoneAndroid, path: '/call-tracking', roles: ['admin', 'staff'] },
  { privilege: ['call-masking', 'call-tracking'], title: 'Assign Call Masking', icon: PhoneAndroid, path: '/call-masking', roles: ['admin', 'staff'] },
  { privilege: ['website-pageviews'], title: 'Website tracking', icon: Web, path: '/website-pageviews', roles: ['admin', 'staff'] },
  { privilege: ['manual-advance-duty'], title: 'Manual Advance Duty', icon: FileDocumentEdit, path: '/manual-advance-duty', roles: ['admin', 'staff'] },

  { privilege: ['customers', 'promo-coupon', 'customer-referrals'], sectionTitle: 'Customers Management', icon: AccountGroup, roles: ['admin', 'staff'] },
  { privilege: ['customers'], title: 'Customers', icon: AccountGroup, path: '/customers', roles: ['admin', 'staff'] },
  { privilege: ['customers', 'customer-referrals'], title: 'Customer Referrals', icon: GiftOutline, path: '/customer-referrals', roles: ['admin', 'staff'] },
  { privilege: ['promo-coupon'], title: 'Promo Coupon', icon: FilePlus, path: '/promo-coupon', roles: ['admin', 'staff'] },

  { privilege: ['drivers', 'driver-wallet-history'], sectionTitle: 'Drivers Management', icon: Car, roles: ['admin', 'staff'] },
  { privilege: ['drivers'], title: 'Drivers', icon: Car, path: '/drivers', roles: ['admin', 'staff'] },
  { privilege: ['driver-wallet-history'], title: 'Driver Wallet History', icon: ListBox, path: '/driver-wallet-history', roles: ['admin', 'staff'] },
  { privilege: ['approve-pending'], title: 'Approve Wallet', icon: ListBox, path: '/driver-wallet-history/approve-pending', roles: ['admin','staff'] },
  { privilege: ['approve-pending-membership'], title: 'Approve Membership', icon: ListBox, path: '/driver-wallet-history/approve-pending-membership', roles: ['admin','staff'] },

  { privilege: ['bank-account-management', 'bank-account-history'], sectionTitle: 'Bank Account Management', icon: Bank, roles: ['admin','staff'] },
  { privilege: ['bank-account-management'], title: 'Bank Account requests', icon: Bank, path: '/bank_accounts/requests', roles: ['admin','staff'] },
  { privilege: ['bank-account-history'], title: 'Bank Account history', icon: List, path: '/bank_accounts/history', roles: ['admin','staff'] },

  { privilege: ['withdraw-requests', 'withdraw-history'], sectionTitle: 'Withdrawal Management', icon: Wallet, roles: ['admin','staff'] },
  { privilege: ['withdraw-requests'], title: 'Withdraw requests', icon: Wallet, path: '/withdrawal/requests', roles: ['admin','staff'] },
  { privilege: ['withdraw-history'], title: 'Withdraw history', icon: List, path: '/withdrawal/history', roles: ['admin','staff'] },

  { privilege: ['trips', 'manual-trips'], sectionTitle: 'Trips Management', icon: MapSearch, roles: ['admin', 'staff'] },
  { privilege: ['trips'], title: 'Trips', icon: MapSearch, path: '/trips', roles: ['admin', 'staff'] },
  { privilege: ['manual-trips'], title: 'Manual Trips', icon: FilePlus, path: '/admin-trips', roles: ['admin', 'staff'] },

  { privilege: ['driver-chat'], sectionTitle: 'Chat', icon: MessageText, roles: ['admin', 'staff'] },
  { privilege: ['driver-chat'], title: 'Driver Chat', icon: MessageText, path: '/chat-driver', roles: ['admin', 'staff'] },

  { privilege: ['zone'], sectionTitle: 'Zone Management', icon: MapMarkerRadius, roles: ['admin', 'staff'] },
  { privilege: ['zone'], title: 'Zone', icon: MapMarkerRadius, path: '/zones', roles: ['admin', 'staff'] },

  { privilege: ['inqueries'], sectionTitle: 'Inquiries Management', icon: FormatListBulleted, roles: ['admin', 'staff'] },
  { privilege: ['inqueries'], title: 'Inquiries', icon: FormatListBulleted, path: '/inqueries', roles: ['admin', 'staff'] },

  { privilege: ['advance-booking', 'common-notifications', 'trip-notification'], sectionTitle: 'Notification Management', icon: Bell, roles: ['admin', 'staff'] },
  { privilege: ['advance-booking'], title: 'Advance Booking', icon: ClipboardList, path: '/advanceBooking', roles: ['admin', 'staff'] },
  { privilege: ['duty-post'], title: 'Driver Duty Post', icon: FormatListBulleted, path: '/driver-duty-post', roles: ['admin','staff'] },

  {
    privilege: ['common-notifications'],
    title: 'Common Notifications',
    icon: Bell,
    path: '/notification-messages',
    badge: notificationCount > 0,
    count: notificationCount,
    roles: ['admin', 'staff']
  },
  {
    privilege: ['trip-notification'],
    title: 'Trip Notification',
    icon: ClipboardList,
    path: '/trip-notifications',
    badge: notificationCount > 0,
    count: notificationCount,
    roles: ['admin', 'staff']
  },

  { privilege: ['payment-management', 'admin-earning'], sectionTitle: 'Payment', icon: CreditCardOutline, roles: ['admin','staff'] },
  { privilege: ['payment-management'], title: 'Payment Management', icon: CreditCardOutline, path: '/payment-management', roles: ['admin','staff'] },
  { privilege: ['admin-earning'], title: 'Admin Earning', icon: CurrencyUsd, path: '/admin-earning', roles: ['admin','staff'] },

  { privilege: ['cities-setup', 'whatsapp-setup', 'force-app-update', 'helpline-numbers', 'whatsapp-keywords', 'support-numbers', 'referral-settings'], sectionTitle: 'Settings', icon: SettingsOutline, roles: ['admin', 'staff'] },
  { privilege: ['cities-setup'], title: 'Cities Setup', icon: MapMarkerRadius, path: '/cities-management', roles: ['admin', 'staff'] },
  { privilege: ['cities-setup'], title: 'City Master List', icon: MapMarkerRadius, path: '/city-masterlist', roles: ['admin', 'staff'] },
  { privilege: ['whatsapp-setup'], title: 'WhatsApp Setup', icon: MessageText, path: '/whatsapp-con', roles: ['admin', 'staff'] },
  { privilege: ['force-app-update'], title: 'Force App Update', icon: AccountCog, path: '/app-versions', roles: ['admin', 'staff'] },
  { privilege: ['settings'], title: 'Settings', icon: Cog, path: '/settings', roles: ['admin', 'staff'] },
  { privilege: ['settings', 'referral-settings'], title: 'Referral Settings', icon: GiftOutline, path: '/referral-settings', roles: ['admin', 'staff'] },
  { privilege: ['helpline-numbers'], title: 'Helpline Numbers', icon: PhoneAndroid, path: '/help-line-number', roles: ['admin', 'staff'] },
  { privilege: ['support-numbers'], title: 'Support Numbers', icon: PhoneAndroid, path: '/support-numbers', roles: ['admin', 'staff'] },
  { privilege: ['promotional-banners'], title: 'Promotional Banners', icon: Bell, path: '/promotional-banners', roles: ['admin', 'staff'] },
  { privilege: ['whatsapp-keywords'], title: 'WhatsApp Keywords', icon: PhoneAndroid, path: '/whatsapp-keywords', roles: ['admin', 'staff'] },

  { privilege: ['outstation-package', 'outstation-fare', 'daily-fare-management', 'package'], sectionTitle: 'Fare Management', icon: Table, roles: ['admin', 'staff'] },
  { privilege: ['outstation-package'], title: 'Outstation Package', icon: FileDocument, path: '/outstation-package', roles: ['admin', 'staff'] },
  { privilege: ['outstation-fare'], title: 'Outstation Fare', icon: FileDocument, path: '/outstation-fare-management', roles: ['admin', 'staff'] },
  { privilege: ['daily-fare-management'], title: 'Daily Fare Management', icon: Table, path: '/daily-fare-management', roles: ['admin', 'staff'] },
  { privilege: ['package'], title: 'Package', icon: FolderOpen, path: '/package', roles: ['admin', 'staff'] },

  { privilege: ['vehicle-category'], sectionTitle: 'Vehicle Management', icon: Car, roles: ['admin', 'staff'] },
  { privilege: ['vehicle-category'], title: 'Vehicle Category', icon: Car, path: '/vehicle-category', roles: ['admin', 'staff'] },

  { privilege: ['view-bookings', 'add-one-way-trip', 'view-trips', 'add-package', 'view-package'], sectionTitle: 'Website Pages', icon: Web, roles: ['admin', 'staff', 'seo'] },
  { privilege: ['view-bookings'], title: 'View Bookings', icon: ViewList, path: '/websiteForm/viewBooking', roles: ['admin', 'staff'] },
  { privilege: ['add-one-way-trip'], title: 'Add One Way Trip', icon: FilePlus, path: '/websiteForm', roles: ['admin', 'staff', 'seo'] },
  { privilege: ['view-trips'], title: 'One Way Trips', icon: FormatListBulleted, path: '/websiteForm/view', roles: ['admin', 'staff', 'seo'] },
  { privilege: ['view-trips'], title: 'Landing Pages', icon: Web, path: '/websiteForm/landing', roles: ['admin', 'staff', 'seo'] },
  { privilege: ['add-package'], title: 'Add Tour Package', icon: ViewGridPlusOutline, path: '/tourPackages', roles: ['admin', 'staff', 'seo'] },
  { privilege: ['view-package'], title: 'Main Tour Packages', icon: FileDocumentEdit, path: '/tourPackages/view', roles: ['admin', 'staff', 'seo'] },

  { privilege: ['add-package', 'view-package', 'add-urbania-package', 'view-urbania-package'], sectionTitle: 'Urbania Tour Packages', icon: Web, roles: ['admin', 'staff', 'seo'] },
  { privilege: ['add-package', 'add-urbania-package'], title: 'Add Urbania Package', icon: ViewGridPlusOutline, path: '/urbaniaTourPackages/add', roles: ['admin', 'staff', 'seo'] },
  { privilege: ['view-package', 'view-urbania-package'], title: 'Urbania Tour Packages', icon: FileDocumentEdit, path: '/urbaniaTourPackages', roles: ['admin', 'staff', 'seo'] },

  { privilege: ['staff-members', 'staff-privilege'], sectionTitle: 'Staff Management', icon: ShieldAccount, roles: ['admin','staff'] },
  { privilege: ['staff-members'], title: 'Staff Members', icon: FileDocumentEdit, path: '/staff', roles: ['admin','staff'] },
  { privilege: ['staff-privilege'], title: 'Staff Privilege', icon: FileDocumentEdit, path: '/staff/privilage', roles: ['admin','staff'] },

  { privilege: ['add-blog', 'view-blogs'], sectionTitle: 'Blogs', icon: Web, roles: ['admin', 'staff', 'seo'] },
  { privilege: ['add-blog'], title: 'Add Blog', icon: FilePlus, path: '/blogs/addBlog', roles: ['admin', 'staff', 'seo'] },
  { privilege: ['view-blogs'], title: 'View Blogs', icon: FormatListBulleted, path: '/blogs', roles: ['admin', 'staff', 'seo'] },

  { privilege: ['view-videos'], sectionTitle: 'Tutorial Videos', icon: Web, roles: ['admin', 'staff', 'seo'] },
  { privilege: ['view-videos'], title: 'View videos', icon: FormatListBulleted, path: '/tutorial', roles: ['admin','staff', 'seo'] },
];
