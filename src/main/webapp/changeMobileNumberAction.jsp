<%@ page import="project.ConnectionProvider"%>
<%@ page import="java.sql.*"%>
<%
String email = (session.getAttribute("email") != null) ? session.getAttribute("email").toString() : "";
if(email.isEmpty()) {
    response.sendRedirect("login.jsp?msg=sessionExpired"); // Redirect to login page if session expired
    return;
}
String mobileNumber=request.getParameter("mobileNumber");
String password=request.getParameter("password");
int check = 0;
try{
	Connection con = ConnectionProvider.getCon();
	Statement st = con.createStatement();
	ResultSet rs = st.executeQuery("select * from users where email='"+email+"' and password='"+password+"'");
	while(rs.next()){
		check = 1;
		st.executeUpdate("update users set mobileNumber='"+mobileNumber+"' where email='"+email+"'");
		response.sendRedirect("changeMobileNumber.jsp?msg:done");
	}
	if(check==0){
		response.sendRedirect("changeMobileNumber.jsp?msg:wrong");
	}
}
catch(Exception e)
{
System.out.println(e);
}%>