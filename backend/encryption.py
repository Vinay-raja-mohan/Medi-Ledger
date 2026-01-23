import os
import io
from cryptography.fernet import Fernet
from typing import Tuple
import base64

class EncryptionService:
    def __init__(self):
        # Generate or load encryption key
        self.key = os.environ.get('ENCRYPTION_KEY')
        if not self.key:
            self.key = Fernet.generate_key().decode()
        if isinstance(self.key, str):
            self.key = self.key.encode()
        self.fernet = Fernet(self.key)
    
    def encrypt_file(self, file_data: bytes) -> Tuple[bytes, str]:
        """Encrypt file data and return encrypted data + key"""
        encrypted_data = self.fernet.encrypt(file_data)
        return encrypted_data, self.key.decode()
    
    def decrypt_file(self, encrypted_data: bytes, key: str = None) -> bytes:
        """Decrypt file data using the provided key or default key"""
        if key:
            fernet = Fernet(key.encode())
        else:
            fernet = self.fernet
        return fernet.decrypt(encrypted_data)

encryption_service = EncryptionService()