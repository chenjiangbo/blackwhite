from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine


def create_engine_and_sessionmaker(database_url: str):
    engine = create_async_engine(
        database_url,
        future=True,
        pool_pre_ping=True,
        pool_recycle=1800,
    )
    sessionmaker = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    return engine, sessionmaker
