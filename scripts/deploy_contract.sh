#!/bin/bash

# MediLedger Deployment Helper Script

echo "======================================"
echo "MediLedger Smart Contract Deployment"
echo "======================================"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${YELLOW}⚠️  PREREQUISITES:${NC}"
echo "1. MetaMask installed with Sepolia testnet configured"
echo "2. Sepolia test ETH in your wallet (get from https://sepoliafaucet.com/)"
echo "3. Private key exported from MetaMask (test wallet only!)"
echo ""

# Check if contract already deployed
if [ -n "$(grep 'CONTRACT_ADDRESS=' /app/backend/.env | grep -v '""')" ]; then
    echo -e "${GREEN}✓ Contract address found in .env${NC}"
    CURRENT_ADDRESS=$(grep REACT_APP_CONTRACT_ADDRESS /app/frontend/.env | cut -d '=' -f2 | tr -d '"')
    echo "Current address: $CURRENT_ADDRESS"
    echo ""
    read -p "Do you want to update the contract address? (y/n): " UPDATE
    if [ "$UPDATE" != "y" ]; then
        echo "Keeping current contract address."
        exit 0
    fi
fi

echo -e "${YELLOW}DEPLOYMENT OPTIONS:${NC}"
echo ""
echo "Option 1: Deploy via Remix IDE (Recommended)"
echo "  1. Go to https://remix.ethereum.org"
echo "  2. Create new file: MediLedger.sol"
echo "  3. Copy content from: /app/contracts/MediLedger.sol"
echo "  4. Compile with Solidity 0.8.0+"
echo "  5. Deploy using 'Injected Provider - MetaMask'"
echo "  6. Copy the deployed contract address"
echo ""

echo "Option 2: Deploy via this script (Advanced)"
echo "  - Requires Node.js, ethers.js, and your private key"
echo ""

read -p "Enter your choice (1/2): " CHOICE

if [ "$CHOICE" = "1" ]; then
    echo ""
    echo -e "${GREEN}Opening Remix IDE...${NC}"
    echo "Please follow the steps above to deploy the contract."
    echo ""
    echo "Contract source: /app/contracts/MediLedger.sol"
    echo ""
    read -p "After deployment, enter the contract address: " CONTRACT_ADDRESS
    
    if [ -z "$CONTRACT_ADDRESS" ]; then
        echo -e "${RED}✗ No address provided. Exiting.${NC}"
        exit 1
    fi
    
    # Validate address format (basic check)
    if [[ ! $CONTRACT_ADDRESS =~ ^0x[a-fA-F0-9]{40}$ ]]; then
        echo -e "${RED}✗ Invalid Ethereum address format${NC}"
        exit 1
    fi
    
    # Update .env files
    echo ""
    echo "Updating environment variables..."
    
    # Backend .env
    sed -i "s|CONTRACT_ADDRESS=\".*\"|CONTRACT_ADDRESS=\"$CONTRACT_ADDRESS\"|" /app/backend/.env
    
    # Frontend .env
    sed -i "s|REACT_APP_CONTRACT_ADDRESS=\".*\"|REACT_APP_CONTRACT_ADDRESS=\"$CONTRACT_ADDRESS\"|" /app/frontend/.env
    
    echo -e "${GREEN}✓ Environment variables updated${NC}"
    echo ""
    
    # Restart services
    echo "Restarting services..."
    sudo supervisorctl restart backend frontend
    
    echo ""
    echo -e "${GREEN}✓ Deployment complete!${NC}"
    echo ""
    echo "Contract Address: $CONTRACT_ADDRESS"
    echo "View on Etherscan: https://sepolia.etherscan.io/address/$CONTRACT_ADDRESS"
    echo ""
    echo "You can now use the application at:"
    echo "https://securemedchain-1.preview.emergentagent.com"
    
elif [ "$CHOICE" = "2" ]; then
    echo ""
    echo -e "${YELLOW}Script-based deployment is not fully implemented.${NC}"
    echo "Please use Remix IDE (Option 1) for deployment."
    echo ""
    echo "If you want to deploy via script:"
    echo "1. Install dependencies: cd /app && npm install ethers hardhat"
    echo "2. Configure hardhat.config.js with Sepolia RPC and private key"
    echo "3. Run: npx hardhat run scripts/deploy.js --network sepolia"
else
    echo -e "${RED}✗ Invalid choice${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}Next Steps:${NC}"
echo "1. Open the application: https://securemedchain-1.preview.emergentagent.com"
echo "2. Register a patient account"
echo "3. Connect MetaMask wallet"
echo "4. Upload a test medical record"
echo ""
echo "See QUICKSTART.md for detailed usage instructions."
