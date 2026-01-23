import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { toast } from 'sonner';
import { Wallet, FileUp, Shield, LogOut } from 'lucide-react';
import apiService from '../services/apiService';
import web3Service from '../services/web3Service';
import { PatientDashboard } from '../components/PatientDashboard';
import { DoctorDashboard } from '../components/DoctorDashboard';

export const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [walletConnected, setWalletConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userData = await apiService.getCurrentUser();
      setUser(userData);
      
      if (web3Service.isConnected()) {
        setWalletConnected(true);
        setWalletAddress(web3Service.getAccount());
      }
    } catch (error) {
      toast.error('Please login again');
      navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  const connectWallet = async () => {
    try {
      const account = await web3Service.connectWallet();
      setWalletConnected(true);
      setWalletAddress(account);
      toast.success('Wallet connected successfully');
    } catch (error) {
      toast.error(error.message || 'Failed to connect wallet');
    }
  };

  const handleLogout = () => {
    apiService.logout();
    web3Service.disconnect();
    navigate('/login');
  };

  if (loading) {
    return (
      <div data-testid="dashboard-loading" className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div data-testid="dashboard-page" className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <nav className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <Shield className="h-8 w-8 text-blue-600" />
            <h1 data-testid="dashboard-title" className="text-2xl font-bold text-gray-800">MediLedger</h1>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm">
              <div className="font-medium">{user?.name}</div>
              <div className="text-gray-500 capitalize">{user?.role}</div>
            </div>
            {!walletConnected ? (
              <Button data-testid="connect-wallet-button" onClick={connectWallet} variant="outline">
                <Wallet className="mr-2 h-4 w-4" />
                Connect Wallet
              </Button>
            ) : (
              <div data-testid="wallet-connected" className="text-sm bg-green-100 text-green-800 px-3 py-2 rounded-md">
                <Wallet className="inline mr-2 h-4 w-4" />
                {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
              </div>
            )}
            <Button data-testid="logout-button" onClick={handleLogout} variant="ghost">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8">
        {!walletConnected && (
          <Card data-testid="wallet-warning" className="mb-6 border-yellow-300 bg-yellow-50">
            <CardHeader>
              <CardTitle className="text-yellow-800">Wallet Not Connected</CardTitle>
              <CardDescription>
                Please connect your MetaMask wallet to interact with blockchain features
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        {user?.role === 'patient' && <PatientDashboard user={user} walletConnected={walletConnected} />}
        {user?.role === 'doctor' && <DoctorDashboard user={user} walletConnected={walletConnected} />}
        {user?.role === 'admin' && (
          <Card data-testid="admin-dashboard">
            <CardHeader>
              <CardTitle>Admin Dashboard</CardTitle>
              <CardDescription>System administration features coming soon</CardDescription>
            </CardHeader>
          </Card>
        )}
      </main>
    </div>
  );
};
