from typing import Tuple


def clamp_pagination(page: int, page_size: int) -> Tuple[int, int, int]:
    """Normalize pagination bounds and return (page, page_size, offset)."""
    safe_page = max(1, page)
    safe_size = max(1, min(100, page_size))
    offset = (safe_page - 1) * safe_size
    return safe_page, safe_size, offset
