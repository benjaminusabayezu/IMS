import argparse
import os
from pathlib import Path

from app import app, db, User


def parse_args():
    parser = argparse.ArgumentParser(
        description='Reset the SQLite database and start the Flask app with a single admin user.'
    )
    parser.add_argument('--full-name', default='Admin User', help='Admin full name')
    parser.add_argument('--phone', default='admin', help='Admin phone or username')
    parser.add_argument('--email', default='admin@example.com', help='Admin email')
    parser.add_argument('--password', default='admin123', help='Admin password')
    parser.add_argument('--host', default='127.0.0.1', help='Host to run the Flask app on')
    parser.add_argument('--port', type=int, default=5000, help='Port to run the Flask app on')
    parser.add_argument('--debug', action='store_true', help='Run Flask in debug mode')
    return parser.parse_args()


def reset_database(full_name, phone, email, password):
    database_uri = app.config.get('SQLALCHEMY_DATABASE_URI', '')
    if not database_uri.startswith('sqlite:///'):
        raise RuntimeError('This reset helper currently supports only SQLite databases.')

    db_path = Path(database_uri.replace('sqlite:///', ''))
    if not db_path.is_absolute():
        db_path = Path(app.root_path) / db_path

    with app.app_context():
        print(f'Resetting database: {db_path}')
        db.session.remove()
        db.engine.dispose()

        if db_path.exists():
            print('Removing existing SQLite database file...')
            db_path.unlink()

        print('Creating new database schema...')
        db.create_all()

        print('Creating default admin user...')
        admin = User(
            full_name=full_name,
            phone=phone,
            email=email,
            role='admin',
            status='active'
        )
        admin.set_password(password)
        db.session.add(admin)
        db.session.commit()

        print('Database reset complete.')
        print(f'Admin credentials: phone={phone}, password={password}')


def main():
    args = parse_args()
    reset_database(
        full_name=args.full_name,
        phone=args.phone,
        email=args.email,
        password=args.password,
    )

    print('Starting Flask application...')
    app.run(host=args.host, port=args.port, debug=args.debug)


if __name__ == '__main__':
    main()
