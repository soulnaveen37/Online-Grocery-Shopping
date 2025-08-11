package project;
import java.sql.*;
public class ConnectionProvider {
public static Connection getCon() {
	try {
		String url = "jdbc:mysql://127.0.0.1:3306/ospjsp";
		String name = "root";
		String password = "@Nav#3719";
		Class.forName("com.mysql.cj.jdbc.Driver");
		Connection conn = DriverManager.getConnection(url,name,password);
		return conn;
	}
	catch(Exception e) {
		System.out.print(e);
		return null;
	}
	
	}
}

