"""
User-scoped storage management utility.

Provides secure, isolated storage for each user's data with:
- User-specific directories
- Path validation to prevent directory traversal
- Automatic directory creation
"""

import os
from pathlib import Path
from typing import Optional

# Base storage directory
BASE_STORAGE_DIR = "storage"


class UserStorage:
    """Manages user-scoped file storage."""
    
    def __init__(self, user_id: int):
        self.user_id = user_id
        self.user_dir = Path(BASE_STORAGE_DIR) / str(user_id)
        
    def get_upload_dir(self) -> Path:
        """Get user's upload directory."""
        upload_dir = self.user_dir / "uploads"
        upload_dir.mkdir(parents=True, exist_ok=True)
        return upload_dir
    
    def get_export_dir(self) -> Path:
        """Get user's export directory."""
        export_dir = self.user_dir / "exports"
        export_dir.mkdir(parents=True, exist_ok=True)
        return export_dir
    
    def get_temp_dir(self) -> Path:
        """Get user's temporary working directory."""
        temp_dir = self.user_dir / "temp"
        temp_dir.mkdir(parents=True, exist_ok=True)
        return temp_dir
    
    def validate_path(self, file_path: str) -> Path:
        """
        Validate that a file path is within user's directory.
        
        Prevents directory traversal attacks.
        Raises ValueError if path is invalid.
        """
        requested_path = Path(file_path).resolve()
        user_dir_resolved = self.user_dir.resolve()
        
        # Check if requested path is within user's directory
        if not str(requested_path).startswith(str(user_dir_resolved)):
            raise ValueError(
                f"Access denied: Path '{file_path}' is outside user directory"
            )
        
        return requested_path
    
    def save_upload(self, filename: str, content: bytes) -> Path:
        """
        Save uploaded file to user's upload directory.
        
        Returns the full path to saved file.
        """
        upload_dir = self.get_upload_dir()
        file_path = upload_dir / filename
        
        with open(file_path, 'wb') as f:
            f.write(content)
        
        return file_path
    
    def get_file_path(self, filename: str, subdir: str = "uploads") -> Path:
        """
        Get path to a file in user's directory.
        
        Args:
            filename: Name of the file
            subdir: Subdirectory (uploads, exports, temp)
        """
        base_path = self.user_dir / subdir / filename
        return self.validate_path(str(base_path))
    
    def list_files(self, subdir: str = "uploads") -> list[str]:
        """List all files in a user's subdirectory."""
        dir_path = self.user_dir / subdir
        if not dir_path.exists():
            return []
        
        return [f.name for f in dir_path.iterdir() if f.is_file()]
    
    def delete_file(self, filename: str, subdir: str = "uploads") -> bool:
        """
        Delete a file from user's directory.
        
        Returns True if deleted, False if file didn't exist.
        """
        file_path = self.get_file_path(filename, subdir)
        
        if file_path.exists():
            file_path.unlink()
            return True
        
        return False


def get_user_storage(user_id: int) -> UserStorage:
    """Factory function to create UserStorage instance."""
    return UserStorage(user_id)
