class Gitvaulty < Formula
  desc "Git-backed secret access control for teams and agents"
  homepage "https://github.com/divB0/gitvaulty"
  url "https://registry.npmjs.org/gitvaulty/-/gitvaulty-4.1.0.tgz"
  sha256 "1bc798e9c52a502f79f2fcaa671d58383ef6c95342923e7370562cbc9218e183"
  license "MIT"

  depends_on "node"

  def install
    system "npm", "install", *std_npm_args
    bin.install_symlink libexec.glob("bin/*")
  end

  test do
    assert_match version.to_s, shell_output("#{bin}/gitvaulty --version")
    assert_match "Git-backed secrets for humans.", shell_output("#{bin}/gitvaulty --help")
  end
end
