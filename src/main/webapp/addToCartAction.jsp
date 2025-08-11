<%@ page import="project.ConnectionProvider"%>
<%@ page import="java.sql.*"%>
<%
String email = (session.getAttribute("email") != null) ? session.getAttribute("email").toString() : null;

if (email == null) {
    response.sendRedirect("login.jsp?msg=please_login"); // Redirect to login page
    return;
}

String product_id = request.getParameter("id");
int quantity = 1;
int product_price = 0;
int product_total = 0;
int cart_total = 0;
int z = 0;

try {
    Connection con = ConnectionProvider.getCon();
    
    // Get product details using PreparedStatement
    PreparedStatement pst1 = con.prepareStatement("SELECT price FROM product WHERE id=?");
    pst1.setString(1, product_id);
    ResultSet rs = pst1.executeQuery();
    
    if (rs.next()) {
        product_price = rs.getInt("price");
        product_total = product_price;
    }
    
    // Check if the product is already in the cart
    PreparedStatement pst2 = con.prepareStatement("SELECT quantity, total FROM cart WHERE product_id=? AND email=? AND address IS NULL");
    pst2.setString(1, product_id);
    pst2.setString(2, email);
    ResultSet rs1 = pst2.executeQuery();
    
    if (rs1.next()) {
        // If product exists in cart, update quantity & total price
        cart_total = rs1.getInt("total") + product_total;
        quantity = rs1.getInt("quantity") + 1;
        z = 1;
        
        PreparedStatement pst3 = con.prepareStatement("UPDATE cart SET total=?, quantity=? WHERE product_id=? AND email=? AND address IS NULL");
        pst3.setInt(1, cart_total);
        pst3.setInt(2, quantity);
        pst3.setString(3, product_id);
        pst3.setString(4, email);
        pst3.executeUpdate();
        
        response.sendRedirect("home.jsp?msg=exist");
    }
    
    if (z == 0) {
        // If product not in cart, insert new entry
        PreparedStatement pst4 = con.prepareStatement("INSERT INTO cart (email, product_id, quantity, price, total) VALUES (?, ?, ?, ?, ?)");
        pst4.setString(1, email);
        pst4.setString(2, product_id);
        pst4.setInt(3, quantity);
        pst4.setInt(4, product_price);
        pst4.setInt(5, product_total);
        pst4.executeUpdate();
        
        response.sendRedirect("home.jsp?msg=added");
    }
} catch (Exception e) {
    e.printStackTrace(); // Print full error in logs for debugging
    response.sendRedirect("home.jsp?msg=invalid");
}
%>
