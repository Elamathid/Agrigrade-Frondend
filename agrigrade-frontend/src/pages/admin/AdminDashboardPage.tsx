import React, { useEffect, useState } from 'react';
import { adminService, AdminDashboardStats } from '../../services/adminService';
import { LoadingState } from '../../components/common/LoadingState';
import { useNotification } from '../../context/NotificationContext';
import { useTranslation } from '../../context/LanguageContext';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  ShoppingBag,
  Sprout,
  ShieldAlert,
  FileCheck,
  Building2,
} from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  const { showToast } = useNotification();
  const { t } = useTranslation();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await adminService.getDashboardStats();
        setStats(data);
      } catch (err: any) {
        showToast(err.message || 'Failed to load dashboard metrics.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return <LoadingState message="Loading Admin Command Center metrics..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#17201A] text-white rounded-3xl p-6 sm:p-8 border border-gray-800 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-block bg-[#2E7D32] text-white text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full mb-2">
              {t('admin.systemOperations', 'System Operations')}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{t('admin.commandCenter', 'Admin Command Center')}</h1>
            <p className="text-xs text-gray-300 mt-1 max-w-xl">
              Real-time platform metrics, user management, marketplace moderation, and audit controls for Tamil Nadu B2B agricultural trade.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/admin/users"
              className="px-4 py-2.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center gap-2"
            >
              <Users className="w-4 h-4" />
              <span>{t('admin.manageUsers', 'Manage Users')}</span>
            </Link>
            <Link
              to="/admin/listings"
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-2 border border-white/20"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{t('admin.moderateListings', 'Moderate Listings')}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#C5E6CC] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#526158]">{t('admin.totalUsers', 'Total Users')}</span>
            <Users className="w-4 h-4 text-[#2E7D32]" />
          </div>
          <div className="text-2xl font-extrabold text-[#17201A]">{stats?.totalUsers || 0}</div>
          <div className="text-[11px] text-[#526158] mt-1 font-semibold">{t('admin.registeredAccounts', 'Registered Accounts')}</div>
        </div>

        <div className="bg-white border border-[#C5E6CC] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#526158]">{t('admin.farmers', 'Farmers')}</span>
            <Sprout className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-[#1B5E20]">{stats?.totalFarmers || 0}</div>
          <div className="text-[11px] text-[#526158] mt-1 font-semibold">
            {stats?.activeFarmers || 0} {t('admin.active', 'Active')} • {stats?.verifiedFarmers || 0} {t('admin.verified', 'Verified')}
          </div>
        </div>

        <div className="bg-white border border-[#C5E6CC] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#526158]">{t('admin.buyers', 'Buyers')}</span>
            <UserCheck className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-blue-900">{stats?.totalBuyers || 0}</div>
          <div className="text-[11px] text-[#526158] mt-1 font-semibold">
            {stats?.activeBuyers || 0} {t('admin.active', 'Active')} • {stats?.verifiedBuyers || 0} {t('admin.verified', 'Verified')}
          </div>
        </div>

        <div className="bg-white border border-[#C5E6CC] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#526158]">{t('admin.suspendedAndModerated', 'Suspended & Moderated')}</span>
            <ShieldAlert className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-extrabold text-rose-700">
            {(stats?.suspendedUsers || 0) + (stats?.suspendedListings || 0)}
          </div>
          <div className="text-[11px] text-[#526158] mt-1 font-semibold">
            {stats?.suspendedListings || 0} {t('admin.listings', 'Listings')} • {stats?.suspendedUsers || 0} {t('admin.users', 'Users')}
          </div>
        </div>

        <div className="bg-white border border-[#C5E6CC] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#526158]">{t('admin.activeListings', 'Active Listings')}</span>
            <ShoppingBag className="w-4 h-4 text-[#2E7D32]" />
          </div>
          <div className="text-2xl font-extrabold text-[#1B5E20]">{stats?.activeListings || 0}</div>
          <div className="text-[11px] text-[#526158] mt-1 font-semibold">
            {stats?.suspendedListings || 0} {t('admin.suspended', 'Suspended')} • {Math.round(stats?.totalListedQuantity || 0).toLocaleString()} {t('admin.liveLoad', 'KG Live Load')}
          </div>
        </div>

        <div className="bg-white border border-[#C5E6CC] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#526158]">{t('admin.completedTrades', 'Completed Trades')}</span>
            <FileCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-800">{stats?.completedTrades || 0}</div>
          <div className="text-[11px] text-[#526158] mt-1 font-semibold">
            {Math.round(stats?.totalTradedQuantity || 0).toLocaleString()} {t('admin.traded', 'KG Traded')}
          </div>
        </div>

        <div className="bg-white border border-[#C5E6CC] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#526158]">{t('admin.cropsAndTaxonomy', 'Crops & Taxonomy')}</span>
            <Sprout className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-900">{stats?.totalCrops || 0}</div>
          <div className="text-[11px] text-[#526158] mt-1 font-semibold">{stats?.totalDiseases || 0} {t('admin.diseaseMaps', 'Disease Maps')}</div>
        </div>

        <div className="bg-white border border-[#C5E6CC] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#526158]">{t('admin.registeredMarkets', 'Registered Markets')}</span>
            <Building2 className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-indigo-900">{stats?.totalMarkets || 0}</div>
          <div className="text-[11px] text-[#526158] mt-1 font-semibold">{t('admin.tnDistricts', '38 TN Districts')}</div>
        </div>
      </div>
    </div>
  );
};
